import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/api-auth";
import { availabilityRulesSchema } from "@/lib/validators/admin";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;
  const parsed = z.string().uuid().safeParse(request.nextUrl.searchParams.get("propertyId"));
  if (!parsed.success) return apiError("Selecciona una proyecto válida.");

  const { data, error } = await auth.context.supabase.from("availability_rules")
    .select("id, property_id, day_of_week, start_time, end_time, active, created_at")
    .eq("property_id", parsed.data).order("day_of_week").order("start_time");
  if (error) return apiError("No fue posible cargar los horarios.", 500);
  return apiSuccess(data ?? []);
}

export async function PUT(request: NextRequest) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let json: unknown;
  try { json = await request.json(); } catch { return apiError("Solicitud inválida."); }
  const parsed = availabilityRulesSchema.safeParse(json);
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message || "Revisa los horarios.");

  const { propertyId, rules } = parsed.data;
  const { error } = await auth.context.supabase.rpc("admin_replace_availability", {
    p_property_id: propertyId,
    p_rules: rules,
  });
  if (error) {
    console.error("No fue posible guardar la disponibilidad.");
    return apiError("No fue posible guardar los horarios.", 500);
  }
  return apiSuccess({ saved: true });
}
