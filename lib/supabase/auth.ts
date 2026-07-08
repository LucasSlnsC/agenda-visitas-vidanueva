import { createSupabaseServerClient } from "./server";

interface AuthUser { id: string }
interface AdminProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string;
}

export function resolveAdminAccess(
  user: AuthUser | null,
  profile: Pick<AdminProfile, "role"> | null,
): "unauthenticated" | "forbidden" | "authorized" {
  if (!user) return "unauthenticated";
  if (!profile || profile.role !== "admin") return "forbidden";
  return "authorized";
}

export async function getAdminAccess() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { status: "unauthenticated" as const };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", user.id)
    .maybeSingle();

  const status = resolveAdminAccess(user, profile);
  if (status !== "authorized") return { status };
  return {
    status: "authorized" as const,
    context: { supabase, user, profile: profile as AdminProfile },
  };
}

export async function getAdminContext() {
  const access = await getAdminAccess();
  return access.status === "authorized" ? access.context : null;
}
