import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/supabase/api-auth";
import { bookingFiltersSchema } from "@/lib/validators/filters";
import { chileDayRange } from "@/lib/dates/chile";
import { apiError, apiSuccess } from "@/lib/utils/api";

const BOOKING_FIELDS = "id, public_code, property_id, broker_name, broker_email, broker_phone, brokerage_name, attendee_count, notes, starts_at, ends_at, occupied_until, status, created_at, updated_at, properties(name, project_name, address, property_code)";

function cleanSearch(value: string): string {
  return value.replace(/[^\p{L}\p{N}\s@.+-]/gu, "").slice(0, 120);
}

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const parsed = bookingFiltersSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return apiError("Los filtros no son válidos.");
  const filters = parsed.data;

  let query = auth.context.supabase.from("bookings")
    .select(BOOKING_FIELDS).order("starts_at", { ascending: true }).limit(500);

  if (filters.propertyId) query = query.eq("property_id", filters.propertyId);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.broker) {
    const broker = cleanSearch(filters.broker);
    if (broker) query = query.or(`broker_name.ilike.%${broker}%,broker_email.ilike.%${broker}%`);
  }
  if (filters.dateFrom) query = query.gte("starts_at", chileDayRange(filters.dateFrom).start.toISOString());
  if (filters.dateTo) query = query.lt("starts_at", chileDayRange(filters.dateTo).end.toISOString());

  const { data, error } = await query;
  if (error) {
    console.error("No fue posible listar las reservas.");
    return apiError("No fue posible cargar las reservas.", 500);
  }
  return apiSuccess(data ?? []);
}
