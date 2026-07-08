import type { NextRequest } from "next/server";
import { addMinutes } from "date-fns";
import { z } from "zod";
import { bookingPatchSchema } from "@/lib/validators/admin";
import { requireAdminApi } from "@/lib/supabase/api-auth";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";
import { chileDateTimeToUtc, chileDayRange, generateAvailableSlots } from "@/lib/dates/chile";
import type { AvailabilityRule, Blackout, Booking, Property } from "@/lib/types";

const BOOKING_FIELDS = "id, public_code, property_id, broker_name, broker_email, broker_phone, brokerage_name, attendee_count, notes, starts_at, ends_at, occupied_until, status, created_at, updated_at, properties(name, project_name, address, property_code)";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const parsedId = z.string().uuid().safeParse((await params).id);
  if (!parsedId.success) return apiError("Reserva inválida.");
  const id = parsedId.data;

  let json: unknown;
  try { json = await request.json(); } catch { return apiError("Solicitud inválida."); }
  const parsed = bookingPatchSchema.safeParse(json);
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message || "Revisa los datos.");

  const input = parsed.data;
  const update: Record<string, string | number | null> = {
    ...(input.brokerName !== undefined && { broker_name: input.brokerName }),
    ...(input.brokerEmail !== undefined && { broker_email: input.brokerEmail.toLowerCase() }),
    ...(input.brokerPhone !== undefined && { broker_phone: input.brokerPhone }),
    ...(input.brokerageName !== undefined && { brokerage_name: input.brokerageName || null }),
    ...(input.attendeeCount !== undefined && { attendee_count: input.attendeeCount }),
    ...(input.notes !== undefined && { notes: input.notes || null }),
    ...(input.status !== undefined && { status: input.status }),
  };

  if (input.propertyId && input.date && input.time) {
    const supabase = auth.context.supabase;
    const { start: dayStart, end: dayEnd } = chileDayRange(input.date);
    const [propertyResult, rulesResult, bookingsResult, blackoutsResult] = await Promise.all([
      supabase.from("properties")
        .select("id, name, project_name, address, property_code, visit_duration_minutes, buffer_minutes, active")
        .eq("id", input.propertyId).maybeSingle(),
      supabase.from("availability_rules")
        .select("property_id, day_of_week, start_time, end_time, active")
        .eq("property_id", input.propertyId).eq("active", true),
      supabase.from("bookings").select("starts_at, occupied_until, status")
        .eq("property_id", input.propertyId).neq("id", id).neq("status", "cancelled")
        .lt("starts_at", dayEnd.toISOString()).gt("occupied_until", dayStart.toISOString()),
      supabase.from("property_blackouts").select("property_id, starts_at, ends_at")
        .or(`property_id.is.null,property_id.eq.${input.propertyId}`)
        .lt("starts_at", dayEnd.toISOString()).gt("ends_at", dayStart.toISOString()),
    ]);
    if (!propertyResult.data) return apiError("La proyecto seleccionada no existe.", 404);
    if (propertyResult.error || rulesResult.error || bookingsResult.error || blackoutsResult.error) {
      return apiError("No fue posible validar el nuevo horario.", 500);
    }

    const property = propertyResult.data as Property;
    const slots = generateAvailableSlots({
      date: input.date,
      property,
      rules: (rulesResult.data ?? []) as AvailabilityRule[],
      bookings: (bookingsResult.data ?? []) as Pick<Booking, "starts_at" | "occupied_until" | "status">[],
      blackouts: (blackoutsResult.data ?? []) as Blackout[],
    });
    if (!slots.some((slot) => slot.time === input.time)) {
      return apiError("El nuevo horario no está disponible.", 409);
    }

    const startsAt = chileDateTimeToUtc(input.date, input.time);
    const endsAt = addMinutes(startsAt, property.visit_duration_minutes);
    update.property_id = input.propertyId;
    update.starts_at = startsAt.toISOString();
    update.ends_at = endsAt.toISOString();
    update.occupied_until = addMinutes(endsAt, property.buffer_minutes).toISOString();
  }

  const { data, error } = await auth.context.supabase.from("bookings")
    .update(update).eq("id", id).select(BOOKING_FIELDS).maybeSingle();
  if (error) {
    if (error.code === "23P01") return apiError("El horario se superpone con otra reserva.", 409);
    console.error("No fue posible actualizar una reserva.");
    return apiError("No fue posible actualizar la reserva.", 500);
  }
  if (!data) return apiError("La reserva no existe.", 404);

  const { error: auditError } = await auth.context.supabase.from("booking_audit_logs").insert({
    booking_id: id,
    action: input.status ? `status_${input.status}` : "updated",
    details: input,
    performed_by: auth.context.user.id,
  });
  if (auditError) console.error("La reserva se actualizó, pero no se pudo registrar la auditoría.");
  return apiSuccess(data);
}


export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const parsedId = z.string().uuid().safeParse((await params).id);
  if (!parsedId.success) return apiError("Reserva inválida.");
  const id = parsedId.data;

  const { data, error } = await auth.context.supabase.from("bookings")
    .update({ status: "cancelled" })
    .eq("id", id)
    .select(BOOKING_FIELDS)
    .maybeSingle();

  if (error) {
    console.error("No fue posible liberar una reserva.");
    return apiError("No fue posible liberar el horario.", 500);
  }
  if (!data) return apiError("La reserva no existe.", 404);

  const { error: auditError } = await auth.context.supabase.from("booking_audit_logs").insert({
    booking_id: id,
    action: "released",
    details: { status: "cancelled", releasedForRebooking: true },
    performed_by: auth.context.user.id,
  });
  if (auditError) console.error("El horario se liberó, pero no se pudo registrar la auditoría.");

  return apiSuccess({ released: true, booking: data });
}
