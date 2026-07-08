import { apiError } from "@/lib/utils/api";
import { getAdminAccess } from "./auth";

export async function requireAdminApi() {
  const access = await getAdminAccess();
  if (access.status === "unauthenticated") {
    return { ok: false as const, response: apiError("Debes iniciar sesión.", 401) };
  }
  if (access.status === "forbidden" || !access.context) {
    return { ok: false as const, response: apiError("No tienes permisos de administración.", 403) };
  }
  return { ok: true as const, context: access.context };
}
