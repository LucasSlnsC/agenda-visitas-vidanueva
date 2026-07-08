import { z } from "zod";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const bookingFiltersSchema = z.object({
  propertyId: z.string().uuid().optional(),
  status: z.enum(["confirmed", "cancelled", "completed", "no_show"]).optional(),
  broker: z.string().trim().max(120).optional(),
  dateFrom: date.optional(),
  dateTo: date.optional(),
}).strict();
