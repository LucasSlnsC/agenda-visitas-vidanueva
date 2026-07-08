import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/api-auth";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const parsedId = z.string().uuid().safeParse((await params).id);
  if (!parsedId.success) return apiError("Bloqueo inválido.");

  const { data, error } = await auth.context.supabase.from("property_blackouts")
    .delete().eq("id", parsedId.data).select("id").maybeSingle();
  if (error) return apiError("No fue posible eliminar el bloqueo.", 500);
  if (!data) return apiError("El bloqueo no existe.", 404);
  return apiSuccess({ deleted: true });
}
