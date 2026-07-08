import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(8).max(200),
}).strict();

export async function POST(request: Request) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);

  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Solicitud inválida."); }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return apiError("Correo o contraseña incorrectos.", 401);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return apiError("Correo o contraseña incorrectos.", 401);

  const { data: profile } = await supabase.from("profiles")
    .select("role").eq("id", data.user.id).eq("role", "admin").maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return apiError("No tienes permisos de administración.", 403);
  }

  return apiSuccess({ authenticated: true });
}
