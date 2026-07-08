import { CompanyLogo } from "@/components/ui/company-logo";
import { BookingForm } from "@/components/booking/booking-form";

export const metadata = { title: "Reservar visita" };

export default function BookingPage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-5 sm:px-6">
          <CompanyLogo />
          <p className="border-l border-slate-200 pl-3 text-sm font-bold text-slate-900 sm:text-base">Agenda de Visitas</p>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Agenda de Visitas</h1>
          <p className="mt-3 text-lg text-slate-600">Agenda tu visita de forma rápida y segura.</p>
        </div>
        <div className="card p-5 sm:p-8"><BookingForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} /></div>
      </div>
    </main>
  );
}
