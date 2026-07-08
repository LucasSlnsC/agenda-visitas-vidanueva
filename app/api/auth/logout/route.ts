import { createSupabaseServerClient } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/utils/api";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";

export async function POST(request: Request) {
  if (!isAllowedMutationOrigin(request)) return apiError("Origen no permitido.", 403);

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();

  const response = apiSuccess({ signedOut: true });
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}
