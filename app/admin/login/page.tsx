import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { CompanyLogo } from "@/components/ui/company-logo";
import { getAdminContext } from "@/lib/supabase/auth";

export const metadata = { title: "Acceso administrativo" };

export default async function AdminLoginPage() {
  if (await getAdminContext()) redirect("/admin/dashboard");
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="card w-full max-w-md p-7 sm:p-9">
        <div className="mb-7 text-center">
          <div className="mb-4 flex justify-center"><CompanyLogo /></div>
          <h1 className="text-2xl font-bold">Agenda de Visitas</h1>
          <p className="mt-2 text-sm text-slate-500">Acceso exclusivo para administración</p>
        </div>
        <LoginForm />
        <p className="mt-6 text-center text-xs text-slate-500">No existe registro público de administradores.</p>
      </section>
    </main>
  );
}
