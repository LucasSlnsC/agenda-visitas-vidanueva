import type { NextRequest } from "next/server";
import { bookingFormSchema } from "@/lib/validators/booking";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";
import { verifyTurnstile } from "@/lib/utils/turnstile";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { chileDayRange, generateAvailableSlots, isChileSunday } from "@/lib/dates/chile";
import { sendBookingEmails } from "@/lib/emails/send-booking-emails";
import type { AvailabilityRule, Blackout, Booking, Property } from "@/lib/types";

const SLOT_TAKEN_MESSAGE = "Ese horario acaba de ser reservado. Por favor selecciona otro horario disponible.";

export async function POST(request: NextRequest) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);

  let body: unknown;
  try { body = await request.json(); } catch { return apiError("La solicitud no es válida."); }

  const parsed = bookingFormSchema.safeParse(body);
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message || "Revisa los datos ingresados.");
  const input = parsed.data;

  if (Date.now() - input.formLoadedAt < 3000) {
    return apiError("Espera unos segundos antes de confirmar la reserva.");
  }
  if (!(await verifyTurnstile(input.turnstileToken))) {
    return apiError("No fue posible verificar la solicitud. Intenta nuevamente.");
  }
  if (isChileSunday(input.date)) {
    return apiError("No se pueden agendar visitas los domingos. Selecciona otro día.");
  }

  try {
    const supabase = createSupabaseServiceClient();
    const { start: dayStart, end: dayEnd } = chileDayRange(input.date);
    const [propertyResult, rulesResult, bookingsResult, blackoutsResult] = await Promise.all([
      supabase.from("properties")
        .select("id, name, project_name, address, property_code, visit_duration_minutes, buffer_minutes, active")
        .eq("id", input.propertyId).eq("active", true).maybeSingle(),
      supabase.from("availability_rules")
        .select("property_id, day_of_week, start_time, end_time, active")
        .eq("property_id", input.propertyId).eq("active", true),
      supabase.from("bookings").select("starts_at, occupied_until, status")
        .eq("property_id", input.propertyId).neq("status", "cancelled")
        .lt("starts_at", dayEnd.toISOString()).gt("occupied_until", dayStart.toISOString()),
      supabase.from("property_blackouts").select("property_id, starts_at, ends_at")
        .or(`property_id.is.null,property_id.eq.${input.propertyId}`)
        .lt("starts_at", dayEnd.toISOString()).gt("ends_at", dayStart.toISOString()),
    ]);

    if (propertyResult.error || !propertyResult.data) {
      return apiError("La proyecto seleccionada ya no está disponible.", 404);
    }
    if (rulesResult.error || bookingsResult.error || blackoutsResult.error) {
      throw new Error("booking_prevalidation_failed");
    }

    const property = propertyResult.data as Property;
    const slots = generateAvailableSlots({
      date: input.date,
      property: { ...property, visit_duration_minutes: 30, buffer_minutes: 0 },
      rules: (rulesResult.data ?? []) as AvailabilityRule[],
      bookings: (bookingsResult.data ?? []) as Pick<Booking, "starts_at" | "occupied_until" | "status">[],
      blackouts: (blackoutsResult.data ?? []) as Blackout[],
    });
    if (!slots.some((slot) => slot.time === input.time)) return apiError(SLOT_TAKEN_MESSAGE, 409);

    const { data, error } = await supabase.rpc("public_create_booking", {
      p_property_id: input.propertyId,
      p_date: input.date,
      p_start_time: input.time,
      p_broker_name: input.brokerName,
      p_broker_email: input.brokerEmail,
      p_broker_phone: input.brokerPhone,
      p_brokerage_name: input.brokerageName,
      p_attendee_count: input.attendeeCount,
      p_notes: input.notes,
    });

    if (error) {
      if (/SLOT_TAKEN|DUPLICATE_BOOKING|BLACKED_OUT|OUTSIDE_AVAILABILITY/.test(error.message)) {
        return apiError(SLOT_TAKEN_MESSAGE, 409);
      }
      console.error("No fue posible crear la reserva pública.");
      return apiError("No fue posible registrar la reserva. Intenta nuevamente.", 500);
    }

    const created = Array.isArray(data) ? data[0] : data;
    if (!created) throw new Error("missing_booking_result");

    try {
      await sendBookingEmails({
        brokerName: input.brokerName,
        brokerEmail: input.brokerEmail,
        brokerPhone: input.brokerPhone,
        brokerageName: input.brokerageName,
        attendeeCount: input.attendeeCount,
        notes: input.notes,
        startsAt: created.starts_at,
        property,
      });
    } catch {
      console.error("La reserva se creó, pero el correo no pudo enviarse.");
    }

    return apiSuccess({ code: created.public_code }, 201);
  } catch {
    console.error("Error interno al crear una reserva pública.");
    return apiError("No fue posible registrar la reserva. Intenta nuevamente.", 500);
  }
}
