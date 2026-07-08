import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/supabase/api-auth";
import { propertySchema } from "@/lib/validators/admin";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";

const PROPERTY_FIELDS = "id, name, project_name, address, property_code, visit_duration_minutes, buffer_minutes, active, created_at, updated_at";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;
  const { data, error } = await auth.context.supabase.from("properties")
    .select(PROPERTY_FIELDS).order("project_name").order("name");
  if (error) return apiError("No fue posible cargar las proyectos.", 500);
  return apiSuccess(data ?? []);
}

export async function POST(request: NextRequest) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let json: unknown;
  try { json = await request.json(); } catch { return apiError("Solicitud inválida."); }
  const parsed = propertySchema.safeParse(json);
  if (!parsed.success) return apiError("Revisa los datos de la proyecto.");

  const input = parsed.data;
  const { data, error } = await auth.context.supabase.from("properties").insert({
    name: input.name,
    project_name: input.projectName || null,
    address: input.address || null,
    property_code: input.propertyCode || null,
    visit_duration_minutes: input.visitDurationMinutes,
    buffer_minutes: input.bufferMinutes,
    active: input.active,
  }).select(PROPERTY_FIELDS).single();
  if (error) {
    if (error.code === "23505") return apiError("Ese código de proyecto ya existe.", 409);
    return apiError("No fue posible crear la proyecto.", 500);
  }
  return apiSuccess(data, 201);
}
