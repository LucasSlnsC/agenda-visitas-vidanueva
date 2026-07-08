import { z } from "zod";
import { isChileSunday } from "@/lib/dates/chile";

const phonePattern = /^[+]?[\d\s().-]{7,25}$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const bookingFormSchema = z.object({
  propertyId: z.string().uuid("Selecciona un proyecto válido."),
  date: z.string().regex(datePattern, "Selecciona una fecha válida.").refine((value) => {
    const date = new Date(value + "T12:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Selecciona una fecha válida.")
    .refine((value) => !isChileSunday(value), "No se pueden agendar visitas los domingos."),
  time: z.string().regex(timePattern, "Selecciona una hora válida."),
  brokerName: z.string().trim().min(3, "Ingresa tu nombre completo.").max(120, "El nombre es demasiado largo."),
  brokerEmail: z.string().trim().toLowerCase().email("Ingresa un correo válido.").max(160),
  brokerPhone: z.string().trim().regex(phonePattern, "Ingresa un teléfono válido.").refine(
    (value) => value.replace(/\D/g, "").length >= 7,
    "Ingresa un teléfono válido.",
  ),
  brokerageName: z.string().trim().max(120, "El nombre del broker es demasiado largo.").optional().default(""),
  attendeeCount: z.coerce.number().int().min(1, "Debe asistir al menos una persona.").max(100),
  notes: z.string().trim().max(1000, "Las observaciones no pueden superar 1.000 caracteres.").optional().default(""),
  website: z.string().max(0, "Solicitud inválida.").optional().default(""),
  formLoadedAt: z.coerce.number().int().positive(),
  turnstileToken: z.string().max(3000).optional(),
}).strict();

export type BookingFormInput = z.input<typeof bookingFormSchema>;
export type BookingFormData = z.output<typeof bookingFormSchema>;

export const availabilityQuerySchema = z.object({
  propertyId: z.string().uuid(),
  date: z.string().regex(datePattern),
}).strict();
