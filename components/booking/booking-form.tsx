"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Clock3, Loader2, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { bookingFormSchema, type BookingFormData, type BookingFormInput } from "@/lib/validators/booking";
import { chileToday } from "@/lib/dates/chile";
import type { Property } from "@/lib/types";
import { Turnstile } from "./turnstile";

type PublicProperty = Pick<Property, "id" | "name" | "project_name">;
type PublicSlot = { time: string };

interface ApiResponse<T> { ok: boolean; data?: T; error?: string }

export function BookingForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const router = useRouter();
  const [properties, setProperties] = useState<PublicProperty[]>([]);
  const [availability, setAvailability] = useState<{ key: string; slots: PublicSlot[] }>({ key: "", slots: [] });
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [serverError, setServerError] = useState("");
  const form = useForm<BookingFormInput, unknown, BookingFormData>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      propertyId: "", date: "", time: "", brokerName: "", brokerEmail: "",
      brokerPhone: "", brokerageName: "", attendeeCount: 1, notes: "",
      website: "", formLoadedAt: 0, turnstileToken: "",
    },
  });
  const propertyId = useWatch({ control: form.control, name: "propertyId" });
  const date = useWatch({ control: form.control, name: "date" });
  const selectedTime = useWatch({ control: form.control, name: "time" });
  const availabilityKey = propertyId && date ? `${propertyId}|${date}` : "";
  const slots = availability.key === availabilityKey ? availability.slots : [];
  const loadingSlots = Boolean(availabilityKey && availability.key !== availabilityKey);

  useEffect(() => {
    form.setValue("formLoadedAt", Date.now());
  }, [form]);

  useEffect(() => {
    fetch("/api/public/properties", { cache: "no-store" })
      .then((response) => response.json() as Promise<ApiResponse<PublicProperty[]>>)
      .then((result) => {
        if (!result.ok) throw new Error(result.error);
        setProperties(result.data ?? []);
      })
      .catch(() => setServerError("No fue posible cargar los proyectos. Intenta nuevamente."))
      .finally(() => setLoadingProperties(false));
  }, []);

  useEffect(() => {
    form.setValue("time", "");
    if (!propertyId || !date) return;
    const controller = new AbortController();
    fetch(`/api/public/availability?propertyId=${encodeURIComponent(propertyId)}&date=${date}`, {
      cache: "no-store", signal: controller.signal,
    })
      .then((response) => response.json() as Promise<ApiResponse<PublicSlot[]>>)
      .then((result) => {
        if (!result.ok) throw new Error(result.error);
        setAvailability({ key: `${propertyId}|${date}`, slots: result.data ?? [] });
        setServerError("");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setServerError("No fue posible cargar los horarios. Intenta nuevamente.");
      })
    return () => controller.abort();
  }, [date, propertyId, form]);

  const handleTurnstile = useCallback((token: string) => form.setValue("turnstileToken", token), [form]);

  async function onSubmit(values: BookingFormData) {
    setServerError("");
    try {
      const response = await fetch("/api/public/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json() as ApiResponse<{ code: string }>;
      if (!response.ok || !result.ok || !result.data) {
        setServerError(result.error || "No fue posible registrar la reserva.");
        if (response.status === 409) {
          form.setValue("time", "");
          setAvailability((current) => ({ ...current, slots: current.slots.filter((slot) => slot.time !== values.time) }));
        }
        return;
      }
      router.push(`/confirmacion/${encodeURIComponent(result.data.code)}`);
    } catch {
      setServerError("No fue posible conectar con el servidor. Intenta nuevamente.");
    }
  }

  return (
    <form className="grid gap-8" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <section>
        <div className="mb-5 flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-[#e9f0f6] font-bold text-[#314e69]">1</span><h2 className="text-lg font-bold">Proyecto</h2></div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="field md:col-span-2">
            <label className="label" htmlFor="propertyId">Proyecto</label>
            <select className="input" id="propertyId" disabled={loadingProperties} {...form.register("propertyId")}>
              <option value="">{loadingProperties ? "Cargando proyectos…" : "Selecciona un proyecto"}</option>
              {properties.map((property) => <option key={property.id} value={property.id}>{property.project_name || property.name}</option>)}
            </select>
            {form.formState.errors.propertyId && <p className="error">{form.formState.errors.propertyId.message}</p>}
          </div>
          <div className="field">
            <label className="label" htmlFor="date">Fecha</label>
            <input className="input" id="date" type="date" min={chileToday()} disabled={!propertyId} {...form.register("date")} />
            {form.formState.errors.date && <p className="error">{form.formState.errors.date.message}</p>}
          </div>
          <div className="field">
            <label className="label">Hora</label>
            <div className="min-h-11">
              {loadingSlots ? <div className="flex h-11 items-center gap-2 text-sm text-slate-500"><Loader2 className="animate-spin" size={18} /> Actualizando horarios…</div> :
                !date ? <p className="pt-3 text-sm text-slate-500">Selecciona una fecha.</p> :
                slots.length === 0 ? <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">No hay horarios disponibles ese día.</p> :
                <div className="flex flex-wrap gap-2">{slots.map((slot) => {
                  const selected = selectedTime === slot.time;
                  return <button key={slot.time} type="button" onClick={() => form.setValue("time", slot.time, { shouldValidate: true })}
                    className={`rounded-lg border px-3 py-2 text-sm font-bold ${selected ? "border-[#476785] bg-[#476785] text-white" : "border-slate-300 bg-white text-slate-700 hover:border-[#476785]"}`}>
                    {selected && <Check className="mr-1 inline" size={14} />}{displaySlotTime(slot.time)}
                  </button>;
                })}</div>}
            </div>
            <input type="hidden" {...form.register("time")} />
            {form.formState.errors.time && <p className="error">{form.formState.errors.time.message}</p>}
          </div>
        </div>
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-500"><Clock3 size={16} /> Los horarios disponibles se actualizan en tiempo real.</p>
      </section>

      <section>
        <div className="mb-5 flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-[#e9f0f6] font-bold text-[#314e69]">2</span><h2 className="text-lg font-bold">Datos de contacto</h2></div>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Nombre completo" id="brokerName" error={form.formState.errors.brokerName?.message}><input className="input" id="brokerName" autoComplete="name" {...form.register("brokerName")} /></Field>
          <Field label="Correo electrónico" id="brokerEmail" error={form.formState.errors.brokerEmail?.message}><input className="input" id="brokerEmail" type="email" autoComplete="email" {...form.register("brokerEmail")} /></Field>
          <Field label="Teléfono" id="brokerPhone" error={form.formState.errors.brokerPhone?.message}><input className="input" id="brokerPhone" type="tel" autoComplete="tel" placeholder="+56 9 1234 5678" {...form.register("brokerPhone")} /></Field>
          <Field label="Broker" id="brokerageName" error={form.formState.errors.brokerageName?.message}><input className="input" id="brokerageName" autoComplete="organization" {...form.register("brokerageName")} /></Field>
          <Field label="Números de asistentes" id="attendeeCount" error={form.formState.errors.attendeeCount?.message}><input className="input" id="attendeeCount" type="number" min={1} max={100} {...form.register("attendeeCount")} /></Field>
          <Field label="Observaciones (Datos Cliente)" id="notes" error={form.formState.errors.notes?.message} wide><textarea className="input min-h-24 resize-y" id="notes" rows={3} {...form.register("notes")} /></Field>
        </div>
      </section>

      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="website">Sitio web</label><input id="website" tabIndex={-1} autoComplete="off" {...form.register("website")} />
      </div>
      <input type="hidden" {...form.register("formLoadedAt")} />
      <Turnstile siteKey={turnstileSiteKey} onToken={handleTurnstile} />
      <div className="rounded-xl bg-[#f4f7fa] p-4 text-sm text-slate-600">
        <p className="flex gap-2"><ShieldCheck className="mt-0.5 shrink-0 text-[#476785]" size={18} /> Tus datos serán utilizados únicamente para coordinar esta visita y gestionar la reserva solicitada.</p>
      </div>
      {serverError && <p className="error rounded-xl border border-red-200 bg-red-50 p-4" role="alert">{serverError}</p>}
      <button className="button w-full text-base sm:w-auto sm:justify-self-end" type="submit" disabled={form.formState.isSubmitting || !selectedTime}>
        {form.formState.isSubmitting ? <><Loader2 className="animate-spin" size={18} /> Confirmando…</> : "Confirmar reserva"}
      </button>
    </form>
  );
}

function displaySlotTime(time: string): string {
  return time.replace(/^0/, "");
}

function Field({ label, id, error, wide, children }: { label: string; id: string; error?: string; wide?: boolean; children: React.ReactNode }) {
  return <div className={`field ${wide ? "md:col-span-2" : ""}`}><label className="label" htmlFor={id}>{label}</label>{children}{error && <p className="error">{error}</p>}</div>;
}
