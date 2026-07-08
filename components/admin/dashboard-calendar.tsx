"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import esLocale from "@fullcalendar/core/locales/es";
import type { EventInput } from "@fullcalendar/core";

export function DashboardCalendar({ events }: { events: EventInput[] }) {
  return (
    <FullCalendar
      plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
      initialView="dayGridMonth"
      locales={[esLocale]}
      locale="es"
      timeZone="America/Santiago"
      height="auto"
      events={events}
      headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,timeGridWeek,timeGridDay" }}
      buttonText={{ today: "Hoy", month: "Mes", week: "Semana", day: "Día" }}
      eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
      nowIndicator
    />
  );
}
