"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Building2, CalendarClock, CalendarDays, LayoutDashboard, LogOut, Menu, Settings, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { CompanyLogo } from "@/components/ui/company-logo";

const links = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/propiedades", label: "Proyectos", icon: Building2 },
  { href: "/admin/horarios", label: "Horarios", icon: CalendarClock },
  { href: "/admin/reservas", label: "Reservas", icon: CalendarDays },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings },
];

export function AdminShell({ children, adminName }: { children: React.ReactNode; adminName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        const result = await response.json() as { ok: boolean; data?: { authenticated?: boolean } };
        if (active && (!response.ok || !result.ok || !result.data?.authenticated)) {
          window.location.replace("/admin/login");
        }
      } catch {
        if (active) window.location.replace("/admin/login");
      }
    }

    function handlePageShow(event: PageTransitionEvent) {
      const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (event.persisted || navigation?.type === "back_forward") void verifySession();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") void verifySession();
    }

    void verifySession();
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await createSupabaseBrowserClient().auth.signOut();
    } finally {
      router.replace("/admin/login");
      router.refresh();
      window.location.replace("/admin/login");
    }
  }

  const navigation = (
    <>
      <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-5">
        <CompanyLogo />
        <span className="sr-only">Agenda de Visitas — Administración</span>
      </div>
      <nav className="grid gap-1 p-3">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${pathname === href ? "bg-[#e9f0f6] text-[#314e69]" : "text-slate-600 hover:bg-slate-50"}`}>
            <Icon size={18} />{label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto border-t border-slate-200 p-4">
        <p className="mb-3 truncate text-sm text-slate-600">{adminName}</p>
        <button className="button button-secondary w-full" onClick={signOut} disabled={signingOut}><LogOut size={17} /> {signingOut ? "Cerrando..." : "Cerrar sesión"}</button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="hidden min-h-screen flex-col border-r border-slate-200 bg-white lg:flex">{navigation}</aside>
      {open && <div className="fixed inset-0 z-50 flex lg:hidden">
        <button aria-label="Cerrar menú" className="absolute inset-0 bg-slate-900/35" onClick={() => setOpen(false)} />
        <aside className="relative flex h-full w-[280px] flex-col bg-white shadow-xl">{navigation}</aside>
      </div>}
      <main className="min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
          <button aria-label={open ? "Cerrar menú" : "Abrir menú"} className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
          <p className="ml-auto text-sm font-semibold text-slate-600">{adminName}</p>
        </header>
        <div className="p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
