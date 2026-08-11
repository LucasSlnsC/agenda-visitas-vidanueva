import Link from "next/link";
import { CalendarPlus, CalendarX2, CheckCircle2, Clock3, ListPlus } from "lucide-react";
import { DashboardCalendar } from "@/components/admin/dashboard-calendar";
import { StatusBadge } from "@/components/admin/status-badge";
import { getAdminContext } from "@/lib/supabase/auth";
import { chileWeekRange, formatChileCalendarDateTime, formatChileDateTime } from "@/lib/dates/chile";
import type { Booking } from "@/lib/types";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const context = await getAdminContext();
  if (!context) return null;

  const now = new Date();
  const horizon = new Date(now.getTime() + 90 * 86400000);

  const [{ data: bookings }, { data: latest }] = await Promise.all([
    context.supabase
      .from("bookings")
      .select("*, properties(name, project_name, address, property_code)")
      .gte("starts_at", new Date(now.getTime() - 35 * 86400000).toISOString())
      .lte("starts_at", horizon.toISOString())
      .order("starts_at"),
    context.supabase
      .from("bookings")
      .select("*, properties(name, project_name, address, property_code)")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const all = (bookings ?? []) as Booking[];
  const chileDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const todayKey = chileDate.format(now);
  const today = all.filter((booking) => chileDate.format(new Date(booking.starts_at)) === todayKey && booking.status !== "cancelled").length;
  const weekRange = chileWeekRange(now);
  const week = all.filter((booking) => new Date(booking.starts_at) >= weekRange.start && new Date(booking.starts_at) < weekRange.end && booking.status !== "cancelled").length;
  const upcoming = all.filter((booking) => new Date(booking.starts_at) >= now && booking.status === "confirmed").length;
  const cancelled = all.filter((booking) => booking.status === "cancelled").length;

  const cards = [
    { label: "Visitas de hoy", value: today, icon: Clock3, color: "text-blue-700 bg-blue-50" },
    { label: "Visitas esta semana", value: week, icon: CalendarPlus, color: "text-sky-700 bg-sky-50" },
    { label: "Próximas visitas", value: upcoming, icon: CheckCircle2, color: "text-emerald-700 bg-emerald-50" },
    { label: "Visitas canceladas", value: cancelled, icon: CalendarX2, color: "text-red-700 bg-red-50" },
  ];

  const calendarEvents = all.map((booking) => ({
    id: booking.id,
    title: `${booking.properties?.name ?? "Proyecto"} — ${booking.broker_name}`,
    start: formatChileCalendarDateTime(booking.starts_at),
    end: formatChileCalendarDateTime(booking.ends_at),
    color: booking.status === "cancelled" ? "#b64242" : booking.status === "completed" ? "#257354" : "#476785",
  }));

  return (
    <div className="grid gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Resumen y calendario de visitas.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/reservar" className="button button-secondary">
            <ListPlus size={17} /> Nueva reserva manual
          </Link>
          <Link href="/admin/horarios#bloqueos" className="button">
            <CalendarX2 size={17} /> Bloquear horario
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <div className={`mb-4 grid size-10 place-items-center rounded-xl ${color}`}>
              <Icon size={20} />
            </div>
            <p className="text-3xl font-bold">{value}</p>
            <p className="mt-1 text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <section className="card overflow-hidden p-4 sm:p-6">
        <h2 className="mb-5 text-lg font-bold">Calendario de visitas</h2>
        <DashboardCalendar events={calendarEvents} />
      </section>

      <div className="grid gap-7 xl:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between p-5">
            <h2 className="font-bold">Últimas 10 visitas</h2>
            <Link className="text-sm font-bold text-[#476785]" href="/admin/reservas">Ver todas</Link>
          </div>
          <BookingList bookings={(latest ?? []) as Booking[]} />
        </section>

        <section className="card overflow-hidden">
          <div className="p-5">
            <h2 className="font-bold">Próximas visitas</h2>
          </div>
          <BookingList bookings={all.filter((booking) => booking.status === "confirmed" && new Date(booking.starts_at) >= now).slice(0, 8)} />
        </section>
      </div>
    </div>
  );
}

function BookingList({ bookings }: { bookings: Booking[] }) {
  if (!bookings.length) {
    return <p className="border-t border-slate-200 p-5 text-sm text-slate-500">No hay visitas para mostrar.</p>;
  }

  return (
    <div>
      {bookings.map((booking) => (
        <div key={booking.id} className="flex items-start justify-between gap-4 border-t border-slate-200 p-4">
          <div className="min-w-0">
            <p className="truncate font-semibold">{booking.properties?.name ?? "Proyecto"}</p>
            <p className="mt-1 text-sm text-slate-500">{formatChileDateTime(booking.starts_at)} · {booking.broker_name}</p>
          </div>
          <StatusBadge status={booking.status} />
        </div>
      ))}
    </div>
  );
}
