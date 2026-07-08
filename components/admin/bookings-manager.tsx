"use client";

import { CheckCircle2, Download, Pencil, Search, Trash2, UserX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/admin/status-badge";
import { formatChileDate, formatChileDateInput, formatChileTime } from "@/lib/dates/chile";
import type { Booking, BookingStatus, Property } from "@/lib/types";

const statusOptions: { value: BookingStatus | ""; label: string }[] = [
  { value: "", label: "Todos los estados" }, { value: "confirmed", label: "Confirmadas" },
  { value: "completed", label: "Realizadas" }, { value: "no_show", label: "No asistió" },
  { value: "cancelled", label: "Canceladas" },
];

export function BookingsManager({ initialPropertyId = "" }: { initialPropertyId?: string }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [filters, setFilters] = useState({ propertyId: initialPropertyId, status: "", broker: "", dateFrom: "", dateTo: "" });
  const [applied, setApplied] = useState(filters);
  const [editing, setEditing] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const queryString = useMemo(() => new URLSearchParams(Object.entries(applied).filter(([, value]) => value)).toString(), [applied]);

  async function load() {
    setError("");
    const response = await fetch(`/api/admin/bookings?${queryString}`, { cache: "no-store" });
    const result = await response.json();
    if (result.ok) setBookings(result.data); else setError(result.error);
  }
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/bookings?${queryString}`, { cache: "no-store", signal: controller.signal })
      .then((response) => response.json())
      .then((result) => { if (result.ok) setBookings(result.data); else setError(result.error); })
      .catch((fetchError: unknown) => {
        if (!(fetchError instanceof DOMException && fetchError.name === "AbortError")) setError("No fue posible cargar las reservas.");
      });
    return () => controller.abort();
  }, [queryString]);
  useEffect(() => {
    fetch("/api/admin/properties", { cache: "no-store" }).then((r) => r.json()).then((result) => { if (result.ok) setProperties(result.data); });
  }, []);

  async function updateBooking(id: string, patch: Record<string, unknown>) {
    const response = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch),
    });
    const result = await response.json();
    if (!result.ok) { setError(result.error); return false; }
    setEditing(null); await load(); return true;
  }

  async function releaseBooking(id: string) {
    const confirmed = window.confirm("¿Liberar este horario para que otra persona pueda reservarlo?");
    if (!confirmed) return;
    setError("");
    const response = await fetch(`/api/admin/bookings/${id}`, { method: "DELETE" });
    const result = await response.json();
    if (!result.ok) { setError(result.error || "No fue posible liberar el horario."); return; }
    await load();
  }

  return (
    <div className="grid gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold">Reservas</h1><p className="mt-1 text-sm text-slate-500">Filtra, actualiza y exporta las visitas.</p></div>
        <a className="button" href={`/api/admin/export/bookings?${queryString}`}><Download size={17} /> Exportar CSV</a>
      </div>
      <section className="card p-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <label className="field"><span className="label">Desde</span><input className="input" type="date" value={filters.dateFrom} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} /></label>
          <label className="field"><span className="label">Hasta</span><input className="input" type="date" value={filters.dateTo} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} /></label>
          <label className="field"><span className="label">Proyecto</span><select className="input" value={filters.propertyId} onChange={(e) => setFilters({ ...filters, propertyId: e.target.value })}><option value="">Todas</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="field"><span className="label">Estado</span><select className="input" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>{statusOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
          <label className="field"><span className="label">Broker</span><div className="flex gap-2"><input className="input" placeholder="Nombre o correo" value={filters.broker} onChange={(e) => setFilters({ ...filters, broker: e.target.value })} /><button aria-label="Buscar" className="button" onClick={() => setApplied(filters)}><Search size={17} /></button></div></label>
        </div>
        <button className="button button-secondary mt-4" onClick={() => setApplied(filters)}><Search size={17} /> Aplicar filtros</button>
      </section>
      {error && <p className="error rounded-xl border border-red-200 bg-red-50 p-4">{error}</p>}
      <section className="card overflow-hidden"><div className="table-wrap"><table className="data-table"><thead><tr><th>Fecha</th><th>Hora</th><th>Proyecto</th><th>Proyecto</th><th>Broker</th><th>Correo / Teléfono</th><th>Corredora</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
        {bookings.length ? bookings.map((booking) => <tr key={booking.id}>
          <td>{formatChileDate(booking.starts_at)}</td><td className="font-semibold">{formatChileTime(booking.starts_at)}</td><td>{booking.properties?.name || "—"}</td><td>{booking.properties?.project_name || "—"}</td><td><p className="font-semibold">{booking.broker_name}</p><p className="text-xs text-slate-500">{booking.attendee_count} asistente(s)</p></td><td><p>{booking.broker_email}</p><p className="text-slate-500">{booking.broker_phone}</p></td><td>{booking.brokerage_name || "—"}</td><td><StatusBadge status={booking.status} /></td>
          <td><div className="flex min-w-[170px] flex-wrap gap-2">
            <button title="Editar" className="button button-secondary !min-h-9 !px-3" onClick={() => setEditing(booking)}><Pencil size={14} /></button>
            {booking.status !== "completed" && <button title="Marcar realizada" className="button button-secondary !min-h-9 !px-3 text-emerald-700" onClick={() => updateBooking(booking.id, { status: "completed" })}><CheckCircle2 size={14} /></button>}
            {booking.status !== "no_show" && <button title="Marcar no asistió" className="button button-secondary !min-h-9 !px-3 text-amber-700" onClick={() => updateBooking(booking.id, { status: "no_show" })}><UserX size={14} /></button>}
            {booking.status !== "cancelled" && <button title="Liberar horario para volver a reservar" className="button button-secondary !min-h-9 !px-3 text-red-800" onClick={() => releaseBooking(booking.id)}><Trash2 size={14} /></button>}
          </div></td>
        </tr>) : <tr><td colSpan={9} className="py-12 text-center text-slate-500">No hay reservas que coincidan con los filtros.</td></tr>}
      </tbody></table></div></section>
      {editing && <EditBooking booking={editing} properties={properties} onClose={() => setEditing(null)} onSave={(patch) => updateBooking(editing.id, patch)} />}
    </div>
  );
}

function EditBooking({ booking, properties, onClose, onSave }: { booking: Booking; properties: Property[]; onClose: () => void; onSave: (patch: Record<string, unknown>) => Promise<boolean> }) {
  const initialDate = formatChileDateInput(booking.starts_at);
  const initialTime = formatChileTime(booking.starts_at);
  const [form, setForm] = useState({
    propertyId: booking.property_id, date: initialDate, time: initialTime,
    brokerName: booking.broker_name, brokerEmail: booking.broker_email, brokerPhone: booking.broker_phone,
    brokerageName: booking.brokerage_name ?? "", attendeeCount: booking.attendee_count,
    notes: booking.notes ?? "", status: booking.status,
  });
  const [saving, setSaving] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const patch: Record<string, unknown> = {
      brokerName: form.brokerName, brokerEmail: form.brokerEmail, brokerPhone: form.brokerPhone,
      brokerageName: form.brokerageName, attendeeCount: form.attendeeCount, notes: form.notes, status: form.status,
    };
    if (form.propertyId !== booking.property_id || form.date !== initialDate || form.time !== initialTime) {
      Object.assign(patch, { propertyId: form.propertyId, date: form.date, time: form.time });
    }
    await onSave(patch);
    setSaving(false);
  }
  return <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/40 p-4"><form className="card my-6 w-full max-w-2xl p-6" onSubmit={submit}>
    <h2 className="mb-5 text-xl font-bold">Editar reserva {booking.public_code}</h2>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="field sm:col-span-2"><span className="label">Proyecto</span><select className="input" value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })}>{properties.map((property) => <option key={property.id} value={property.id}>{property.name} — {property.project_name || "Sin proyecto"}</option>)}</select></label>
      <EditInput label="Fecha" type="date" value={form.date} onChange={(date) => setForm({ ...form, date })} />
      <EditInput label="Hora" type="time" value={form.time} onChange={(time) => setForm({ ...form, time })} />
      <EditInput label="Nombre" value={form.brokerName} onChange={(brokerName) => setForm({ ...form, brokerName })} />
      <EditInput label="Correo" type="email" value={form.brokerEmail} onChange={(brokerEmail) => setForm({ ...form, brokerEmail })} />
      <EditInput label="Teléfono" value={form.brokerPhone} onChange={(brokerPhone) => setForm({ ...form, brokerPhone })} />
      <EditInput label="Corredora" value={form.brokerageName} onChange={(brokerageName) => setForm({ ...form, brokerageName })} />
      <EditInput label="Asistentes" type="number" value={String(form.attendeeCount)} onChange={(value) => setForm({ ...form, attendeeCount: Number(value) })} />
      <label className="field"><span className="label">Estado</span><select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as BookingStatus })}>{statusOptions.filter((s) => s.value).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
      <label className="field sm:col-span-2"><span className="label">Observaciones</span><textarea className="input min-h-24" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
    </div>
    <div className="mt-6 flex justify-end gap-2"><button type="button" className="button button-secondary" onClick={onClose}>Cerrar</button><button className="button" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</button></div>
  </form></div>;
}

function EditInput({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return <label className="field"><span className="label">{label}</span><input className="input" required type={type} min={type === "number" ? 1 : undefined} value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}
