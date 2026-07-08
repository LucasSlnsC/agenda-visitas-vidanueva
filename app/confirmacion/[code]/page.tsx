import Link from "next/link";
import { CheckCircle2, MailCheck } from "lucide-react";

export const metadata = { title: "Visita reservada" };

export default function ConfirmationPage() {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="card w-full max-w-lg p-7 text-center sm:p-10">
        <CheckCircle2 className="mx-auto mb-5 text-[#257354]" size={58} strokeWidth={1.8} />
        <h1 className="text-3xl font-bold">¡Visita reservada!</h1>
        <p className="mt-3 text-slate-600">Tu visita fue registrada correctamente.</p>
        <div className="my-7 rounded-xl bg-[#f4f7fa] p-5 text-left">
          <div className="flex gap-3">
            <MailCheck className="mt-0.5 shrink-0 text-[#476785]" size={22} />
            <div>
              <p className="font-bold text-slate-800">Revisa tu correo</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">Te enviaremos la confirmación de la visita con los departamentos a revisar y la clave del candado correspondiente al proyecto.</p>
            </div>
          </div>
        </div>
        <Link className="button w-full" href="/reservar">Reservar otra visita</Link>
      </section>
    </main>
  );
}
