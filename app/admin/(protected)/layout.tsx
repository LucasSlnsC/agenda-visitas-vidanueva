import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAdminContext } from "@/lib/supabase/auth";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const context = await getAdminContext();
  if (!context) redirect("/admin/login");
  return <AdminShell adminName={context.profile.full_name || context.profile.email || "Administradora"}>{children}</AdminShell>;
}
