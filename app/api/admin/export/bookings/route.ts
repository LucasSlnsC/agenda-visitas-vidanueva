import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/supabase/api-auth";
import { bookingFiltersSchema } from "@/lib/validators/filters";
import { chileDayRange, formatChileDate, formatChileTime } from "@/lib/dates/chile";
import { apiError } from "@/lib/utils/api";
import { csvCell } from "@/lib/utils/csv";

const BOOKING_FIELDS = "id, public_code, property_id, broker_name, broker_email, broker_phone, brokerage_name, attendee_count, notes, starts_at, ends_at, occupied_until, status, created_at, updated_at, properties(name, project_name, address, property_code)";

function cleanSearch(value: string): string {
  return value.replace(/[^\p{L}\p{N}\s@.+-]/gu, "").slice(0, 120);
}

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const parsed = bookingFiltersSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return apiError("Los filtros no son válidos.");
  const filters = parsed.data;

  let query = auth.context.supabase.from("bookings")
    .select(BOOKING_FIELDS).order("starts_at", { ascending: true }).limit(5000);

  if (filters.propertyId) query = query.eq("property_id", filters.propertyId);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.broker) {
    const broker = cleanSearch(filters.broker);
    if (broker) query = query.or(`broker_name.ilike.%${broker}%,broker_email.ilike.%${broker}%`);
  }
  if (filters.dateFrom) query = query.gte("starts_at", chileDayRange(filters.dateFrom).start.toISOString());
  if (filters.dateTo) query = query.lt("starts_at", chileDayRange(filters.dateTo).end.toISOString());

  const { data, error } = await query;
  if (error) return apiError("No fue posible exportar las reservas.", 500);

  const headers = ["Fecha", "Hora", "Código", "Proyecto", "Proyecto", "Broker", "Correo", "Teléfono", "Corredora", "Asistentes", "Estado", "Observaciones"];
  const rows = (data ?? []).map((booking) => {
    const property = Array.isArray(booking.properties) ? booking.properties[0] : booking.properties;
    return [
      formatChileDate(booking.starts_at), formatChileTime(booking.starts_at), booking.public_code,
      property?.name, property?.project_name, booking.broker_name,
      booking.broker_email, booking.broker_phone, booking.brokerage_name,
      booking.attendee_count, booking.status, booking.notes,
    ].map(csvCell).join(",");
  });
  const csv = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reservas-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
