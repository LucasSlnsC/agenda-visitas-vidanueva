import { z } from "zod";
import { isChileSunday } from "@/lib/dates/chile";

export const propertySchema = z.object({
  name: z.string().trim().min(2).max(120),
  projectName: z.string().trim().max(120).optional().default(""),
  address: z.string().trim().max(240).optional().default(""),
  propertyCode: z.string().trim().max(40).optional().default(""),
  visitDurationMinutes: z.coerce.number().int().min(5).max(480),
  bufferMinutes: z.coerce.number().int().min(0).max(240),
  active: z.boolean().default(true),
}).strict();

const availabilityRuleSchema = z.object({
  dayOfWeek: z.number().int().min(1, "No se pueden configurar horarios los domingos.").max(6),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  active: z.boolean().default(true),
}).strict().refine((rule) => rule.startTime < rule.endTime, {
  message: "La hora de inicio debe ser anterior al cierre.",
});

export const availabilityRulesSchema = z.object({
  propertyId: z.string().uuid(),
  rules: z.array(availabilityRuleSchema).max(50),
}).strict();

export const blackoutSchema = z.object({
  propertyId: z.string().uuid().nullable(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  reason: z.string().trim().max(240).optional().default(""),
}).strict().refine((value) => new Date(value.startsAt) < new Date(value.endsAt), {
  message: "El bloqueo debe terminar después de comenzar.",
});

export const bookingPatchSchema = z.object({
  propertyId: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  brokerName: z.string().trim().min(3).max(120).optional(),
  brokerEmail: z.string().trim().email().max(160).optional(),
  brokerPhone: z.string().trim().min(7).max(25).optional(),
  brokerageName: z.string().trim().max(120).nullable().optional(),
  attendeeCount: z.coerce.number().int().min(1).max(100).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(["confirmed", "cancelled", "completed", "no_show"]).optional(),
}).strict()
  .refine((value) => Object.keys(value).length > 0, "No hay cambios para guardar.")
  .refine((value) => {
    const count = [value.propertyId, value.date, value.time].filter(Boolean).length;
    return count === 0 || count === 3;
  }, "Para cambiar el horario debes indicar proyecto, fecha y hora.")
  .refine((value) => !value.date || !isChileSunday(value.date), "No se pueden agendar visitas los domingos.");
