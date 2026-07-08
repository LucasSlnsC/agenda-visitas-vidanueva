import { getAdminAccess } from "@/lib/supabase/auth";
import { apiSuccess } from "@/lib/utils/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await getAdminAccess();
  const response = apiSuccess({ authenticated: access.status === "authorized" });
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}
