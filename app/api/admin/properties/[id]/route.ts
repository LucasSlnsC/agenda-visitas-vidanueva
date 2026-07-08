import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/api-auth";
import { propertySchema } from "@/lib/validators/admin";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";

const PROPERTY_FIELDS = "id, name, project_name, address, property_code, visit_duration_minutes, buffer_minutes, active, created_at, updated_at";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const parsedId = z.string().uuid().safeParse((await params).id);
  if (!parsedId.success) return apiError("Proyecto inválida.");

  let json: unknown;
  try { json = await request.json(); } catch { return apiError("Solicitud inválida."); }
  const parsed = propertySchema.partial().strict().safeParse(json);
  if (!parsed.success || Object.keys(parsed.data).length === 0) return apiError("Revisa los datos.");

  const input = parsed.data;
  const update = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.projectName !== undefined && { project_name: input.projectName || null }),
    ...(input.address !== undefined && { address: input.address || null }),
    ...(input.propertyCode !== undefined && { property_code: input.propertyCode || null }),
    ...(input.visitDurationMinutes !== undefined && { visit_duration_minutes: input.visitDurationMinutes }),
    ...(input.bufferMinutes !== undefined && { buffer_minutes: input.bufferMinutes }),
    ...(input.active !== undefined && { active: input.active }),
  };
  const { data, error } = await auth.context.supabase.from("properties")
    .update(update).eq("id", parsedId.data).select(PROPERTY_FIELDS).maybeSingle();
  if (error) {
    if (error.code === "23505") return apiError("Ese código de proyecto ya existe.", 409);
    return apiError("No fue posible actualizar la proyecto.", 500);
  }
  if (!data) return apiError("La proyecto no existe.", 404);
  return apiSuccess(data);
}
