import { apiError, apiSuccess } from "@/lib/utils/api";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await createSupabaseServiceClient()
      .from("properties")
      .select("id, name, project_name")
      .eq("active", true)
      .order("project_name")
      .order("name");
    if (error) throw new Error("public_properties_query_failed");
    return apiSuccess(data ?? []);
  } catch {
    console.error("No fue posible obtener las proyectos públicas.");
    return apiError("No fue posible cargar las proyectos. Intenta nuevamente.", 500);
  }
}
