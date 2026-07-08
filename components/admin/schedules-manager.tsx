"use client";

import { CalendarX2, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { chileDateTimeToUtc, formatChileDateTime } from "@/lib/dates/chile";
import type { AvailabilityRule, Blackout, Property } from "@/lib/types";

const days = [
  { value: 1, label: "Lunes" },
  { value: 2, label: "Martes" },
  { value: 3, label: "Miércoles" },
  { value: 4, label: "Jueves" },
  { value: 5, label: "Viernes" },
  { value: 6, label: "Sábado" },
];
type RuleDraft = { dayOfWeek: number; startTime: string; endTime: string; active: boolean };
type BlackoutRow = Blackout & { properties?: { name: string; project_name: string | null } | null };

export function SchedulesManager({ initialPropertyId = "" }: { initialPropertyId?: string }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState(initialPropertyId);
  const [rules, setRules] = useState<RuleDraft[]>([]);
  const [blackouts, setBlackouts] = useState<BlackoutRow[]>([]);
  const [blackout, setBlackout] = useState({ propertyId: "", startsAt: "", endsAt: "", reason: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadBlackouts() {
    const response = await fetch("/api/admin/blackouts", { cache: "no-store" });
    const result = await response.json();
    if (result.ok) setBlackouts(result.data);
  }
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/properties", { cache: "no-store" }).then((response) => response.json()),
      fetch("/api/admin/blackouts", { cache: "no-store" }).then((response) => response.json()),
    ]).then(([propertyResult, blackoutResult]) => {
      if (!active) return;
      if (propertyResult.ok) {
        setProperties(propertyResult.data);
        setPropertyId((current) => current || propertyResult.data[0]?.id || "");
      }
      if (blackoutResult.ok) setBlackouts(blackoutResult.data);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!propertyId) return;
    fetch(`/api/admin/availability?propertyId=${propertyId}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((result) => {
        if (result.ok) setRules((result.data as AvailabilityRule[]).map((rule) => ({
          dayOfWeek: rule.day_of_week, startTime: rule.start_time.slice(0, 5), endTime: rule.end_time.slice(0, 5), active: rule.active,
        })));
        else setError(result.error);
      });
  }, [propertyId]);

  function addRule(dayOfWeek = 1) {
    setRules([...rules, { dayOfWeek, startTime: "09:00", endTime: "20:00", active: true }]);
  }
  async function saveRules() {
    setError(""); setMessage("");
    const response = await fetch("/api/admin/availability", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyId, rules }),
    });
    const result = await response.json();
    if (result.ok) setMessage("Horarios guardados correctamente."); else setError(result.error);
  }
  async function createBlackout(event: React.FormEvent) {
    event.preventDefault(); setError(""); setMessage("");
    const [startDate, startTime] = blackout.startsAt.split("T");
    const [endDate, endTime] = blackout.endsAt.split("T");
    const response = await fetch("/api/admin/blackouts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        propertyId: blackout.propertyId || null,
        startsAt: chileDateTimeToUtc(startDate, startTime).toISOString(),
        endsAt: chileDateTimeToUtc(endDate, endTime).toISOString(),
        reason: blackout.reason,
      }),
    });
    const result = await response.json();
    if (result.ok) {
      setBlackout({ propertyId: "", startsAt: "", endsAt: "", reason: "" });
      setMessage("Bloqueo creado correctamente."); await loadBlackouts();
    } else setError(result.error);
  }
  async function removeBlackout(id?: string) {
    if (!id) return;
    const response = await fetch(`/api/admin/blackouts/${id}`, { method: "DELETE" });
    const result = await response.json();
    if (result.ok) await loadBlackouts(); else setError(result.error);
  }

  return (
    <div className="grid gap-7">
      <div><h1 className="text-2xl font-bold">Horarios y bloqueos</h1><p className="mt-1 text-sm text-slate-500">Define varios rangos por día y excepciones de calendario.</p></div>
      {error && <p className="error rounded-xl border border-red-200 bg-red-50 p-4">{error}</p>}
      {message && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{message}</p>}
      <section className="card p-5 sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <label className="field max-w-md flex-1"><span className="label">Proyecto</span><select className="input" value={propertyId} onChange={(event) => setPropertyId(event.target.value)}>{properties.map((property) => <option key={property.id} value={property.id}>{property.name} — {property.project_name || "Sin proyecto"}</option>)}</select></label>
          <button className="button button-secondary" onClick={() => addRule()} disabled={!propertyId}><Plus size={17} /> Agregar rango</button>
        </div>
        <div className="grid gap-3">
          {rules.map((rule, index) => <div key={index} className="grid items-end gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
            <label className="field"><span className="label">Día</span><select className="input" value={rule.dayOfWeek} onChange={(event) => setRules(rules.map((item, i) => i === index ? { ...item, dayOfWeek: Number(event.target.value) } : item))}>{days.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}</select></label>
            <label className="field"><span className="label">Desde</span><input className="input" type="time" step={1800} value={rule.startTime} onChange={(event) => setRules(rules.map((item, i) => i === index ? { ...item, startTime: event.target.value } : item))} /></label>
            <label className="field"><span className="label">Hasta</span><input className="input" type="time" step={1800} value={rule.endTime} onChange={(event) => setRules(rules.map((item, i) => i === index ? { ...item, endTime: event.target.value } : item))} /></label>
            <button aria-label="Eliminar rango" className="button button-secondary text-red-700" onClick={() => setRules(rules.filter((_, i) => i !== index))}><Trash2 size={17} /></button>
          </div>)}
          {!rules.length && <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">Esta proyecto no tiene horarios disponibles configurados.</p>}
        </div>
        <button className="button mt-5" onClick={saveRules} disabled={!propertyId}><Save size={17} /> Guardar horarios</button>
      </section>

      <section id="bloqueos" className="card p-5 sm:p-6">
        <div className="mb-5"><h2 className="text-lg font-bold">Bloquear horario</h2><p className="mt-1 text-sm text-slate-500">Un bloqueo sin proyecto afecta a todos los proyectos.</p></div>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={createBlackout}>
          <label className="field md:col-span-2"><span className="label">Proyecto</span><select className="input" value={blackout.propertyId} onChange={(event) => setBlackout({ ...blackout, propertyId: event.target.value })}><option value="">Todos los proyectos</option>{properties.map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}</select></label>
          <label className="field"><span className="label">Inicio</span><input className="input" type="datetime-local" required value={blackout.startsAt} onChange={(event) => setBlackout({ ...blackout, startsAt: event.target.value })} /></label>
          <label className="field"><span className="label">Fin</span><input className="input" type="datetime-local" required value={blackout.endsAt} onChange={(event) => setBlackout({ ...blackout, endsAt: event.target.value })} /></label>
          <label className="field md:col-span-2"><span className="label">Motivo</span><input className="input" maxLength={240} value={blackout.reason} onChange={(event) => setBlackout({ ...blackout, reason: event.target.value })} /></label>
          <button className="button md:col-span-2 md:justify-self-end"><CalendarX2 size={17} /> Crear bloqueo</button>
        </form>
      </section>

      <section className="card overflow-hidden"><div className="p-5"><h2 className="font-bold">Bloqueos recientes</h2></div><div className="table-wrap"><table className="data-table"><thead><tr><th>Inicio</th><th>Fin</th><th>Proyecto</th><th>Motivo</th><th></th></tr></thead><tbody>
        {blackouts.length ? blackouts.map((item) => <tr key={item.id}><td>{formatChileDateTime(item.starts_at)}</td><td>{formatChileDateTime(item.ends_at)}</td><td>{item.properties?.name || "Todas"}</td><td>{item.reason || "—"}</td><td><button aria-label="Eliminar bloqueo" className="button button-secondary !min-h-9 !px-3 text-red-700" onClick={() => removeBlackout(item.id)}><Trash2 size={15} /></button></td></tr>) : <tr><td colSpan={5} className="text-slate-500">No hay bloqueos registrados.</td></tr>}
      </tbody></table></div></section>
    </div>
  );
}
