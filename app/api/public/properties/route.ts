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

    if (error) throw error;

    return apiSuccess(data ?? []);
  } catch (error) {
    console.error("No fue posible obtener los proyectos públicos.", error);
    return apiError("No fue posible cargar los proyectos. Intenta nuevamente.", 500);
  }
}
