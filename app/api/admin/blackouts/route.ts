import type { NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/supabase/api-auth";
import { blackoutSchema } from "@/lib/validators/admin";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;
  const { data, error } = await auth.context.supabase.from("property_blackouts")
    .select("id, property_id, starts_at, ends_at, reason, created_at, properties(name, project_name)")
    .order("starts_at", { ascending: false }).limit(100);
  if (error) return apiError("No fue posible cargar los bloqueos.", 500);
  return apiSuccess(data ?? []);
}

export async function POST(request: NextRequest) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let json: unknown;
  try { json = await request.json(); } catch { return apiError("Solicitud inválida."); }
  const parsed = blackoutSchema.safeParse(json);
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message || "Revisa el bloqueo.");

  const input = parsed.data;
  const { data, error } = await auth.context.supabase.from("property_blackouts").insert({
    property_id: input.propertyId,
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    reason: input.reason || null,
  }).select("id, property_id, starts_at, ends_at, reason, created_at").single();
  if (error) return apiError("No fue posible crear el bloqueo.", 500);
  return apiSuccess(data, 201);
}
