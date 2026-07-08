import type { NextRequest } from "next/server";
import { availabilityQuerySchema } from "@/lib/validators/booking";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { chileDayRange, generateAvailableSlots, isChileSunday } from "@/lib/dates/chile";
import type { AvailabilityRule, Blackout, Booking, Property } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const parsed = availabilityQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return apiError("Selecciona una proyecto y fecha válidas.");

  try {
    const supabase = createSupabaseServiceClient();
    const { propertyId, date } = parsed.data;
    if (isChileSunday(date)) return apiSuccess([]);
    const { start: dayStart, end: dayEnd } = chileDayRange(date);

    const [propertyResult, rulesResult, bookingsResult, blackoutsResult] = await Promise.all([
      supabase.from("properties")
        .select("id, visit_duration_minutes, buffer_minutes, active")
        .eq("id", propertyId).eq("active", true).maybeSingle(),
      supabase.from("availability_rules")
        .select("property_id, day_of_week, start_time, end_time, active")
        .eq("property_id", propertyId).eq("active", true),
      supabase.from("bookings").select("starts_at, occupied_until, status")
        .eq("property_id", propertyId).neq("status", "cancelled")
        .lt("starts_at", dayEnd.toISOString()).gt("occupied_until", dayStart.toISOString()),
      supabase.from("property_blackouts").select("property_id, starts_at, ends_at")
        .or(`property_id.is.null,property_id.eq.${propertyId}`)
        .lt("starts_at", dayEnd.toISOString()).gt("ends_at", dayStart.toISOString()),
    ]);

    if (propertyResult.error || !propertyResult.data) return apiError("La proyecto no está disponible.", 404);
    if (rulesResult.error || bookingsResult.error || blackoutsResult.error) throw new Error("availability_query_failed");

    const slots = generateAvailableSlots({
      date,
      property: { ...(propertyResult.data as Property), visit_duration_minutes: 30, buffer_minutes: 0 },
      rules: (rulesResult.data ?? []) as AvailabilityRule[],
      bookings: (bookingsResult.data ?? []) as Pick<Booking, "starts_at" | "occupied_until" | "status">[],
      blackouts: (blackoutsResult.data ?? []) as Blackout[],
    });
    return apiSuccess(slots.map(({ time }) => ({ time })));
  } catch {
    console.error("No fue posible calcular la disponibilidad.");
    return apiError("No fue posible cargar los horarios. Intenta nuevamente.", 500);
  }
}
