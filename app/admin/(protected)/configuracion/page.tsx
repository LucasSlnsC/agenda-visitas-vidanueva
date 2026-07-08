import { CheckCircle2, CircleAlert, Mail, ShieldCheck } from "lucide-react";

export const metadata = { title: "Configuración" };

function isEmailJsReady() {
  return Boolean(
    process.env.EMAILJS_SERVICE_ID &&
    process.env.EMAILJS_PUBLIC_KEY &&
    process.env.EMAILJS_PRIVATE_KEY &&
    process.env.EMAILJS_ADMIN_TEMPLATE_ID &&
    process.env.EMAILJS_BROKER_TEMPLATE_ID,
  );
}

export default function SettingsPage() {
  const emailJsReady = isEmailJsReady();
  const items = [
    { label: "Supabase público", configured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) },
    { label: "Clave privada Supabase", configured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) },
    { label: "EmailJS", configured: emailJsReady },
    { label: "Correo de alerta admin", configured: Boolean(process.env.ADMIN_NOTIFICATION_EMAIL) },
    { label: "Cloudflare Turnstile", configured: Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY) },
  ];
  return <div className="grid max-w-4xl gap-7">
    <div><h1 className="text-2xl font-bold">Configuración</h1><p className="mt-1 text-sm text-slate-500">Estado de integraciones. Los secretos nunca se muestran aquí.</p></div>
    <section className="card overflow-hidden">{items.map((item) => <div key={item.label} className="flex items-center justify-between border-b border-slate-200 p-5 last:border-0"><span className="font-semibold">{item.label}</span><span className={`badge ${item.configured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{item.configured ? <><CheckCircle2 className="mr-1" size={14} /> Configurado</> : <><CircleAlert className="mr-1" size={14} /> Pendiente</>}</span></div>)}</section>
    <section className="card p-6"><div className="flex gap-3"><ShieldCheck className="shrink-0 text-[#476785]" /><div><h2 className="font-bold">Seguridad</h2><p className="mt-2 text-sm leading-6 text-slate-600">La creación de administradores se realiza manualmente en Supabase.</p></div></div></section>
    <section className="card p-6"><div className="flex gap-3"><Mail className="shrink-0 text-[#476785]" /><div><h2 className="font-bold">Correos automáticos</h2><p className="mt-2 text-sm leading-6 text-slate-600">La app usa EmailJS para enviar la alerta a la administradora y la confirmación al broker.</p></div></div></section>
  </div>;
}
