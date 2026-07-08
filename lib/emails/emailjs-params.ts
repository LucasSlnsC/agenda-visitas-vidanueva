import { formatChileDateTime, formatChileLongDate, formatChileTime } from "@/lib/dates/chile";
import { getProjectVisitInstructions } from "./project-visit-instructions";
import type { Property } from "@/lib/types";

export interface EmailBooking {
  brokerName: string;
  brokerEmail: string;
  brokerPhone: string;
  brokerageName: string;
  attendeeCount: number;
  notes: string;
  startsAt: string;
  property: Pick<Property, "name" | "project_name" | "address" | "property_code">;
}

export type TemplateParams = Record<string, string | number>;

function getVisitContext(booking: EmailBooking) {
  const instructions = getProjectVisitInstructions(booking.property);
  const projectName = instructions?.projectName || booking.property.project_name || booking.property.name;

  return {
    projectName,
    address: booking.property.address || "Por confirmar",
    visitDate: formatChileLongDate(booking.startsAt),
    visitDateTime: formatChileDateTime(booking.startsAt),
    visitTime: formatChileTime(booking.startsAt),
    apartments: instructions?.apartments || "Por confirmar",
    lockCode: instructions?.lockCode || "Por confirmar",
  };
}

export function buildEmailJsTemplateParams(booking: EmailBooking, adminEmail: string) {
  const visit = getVisitContext(booking);
  const common = {
    project_name: visit.projectName,
    address: visit.address,
    visit_date: visit.visitDate,
    visit_datetime: visit.visitDateTime,
    visit_time: visit.visitTime,
    apartments: visit.apartments,
    lock_code: visit.lockCode,
    broker_name: booking.brokerName,
    broker_email: booking.brokerEmail,
    broker_phone: booking.brokerPhone,
    broker: booking.brokerageName || "?",
    attendee_count: booking.attendeeCount,
    notes: booking.notes || "?",
  } satisfies TemplateParams;

  return {
    admin: {
      ...common,
      to_email: adminEmail,
      admin_email: adminEmail,
      subject: `Nueva visita reservada: ${visit.projectName} - ${visit.visitDateTime}`,
    } satisfies TemplateParams,
    broker: {
      ...common,
      to_email: booking.brokerEmail,
      subject: `Confirmación de visita - ${visit.projectName}`,
    } satisfies TemplateParams,
  };
}
