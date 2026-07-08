"use client";

import Link from "next/link";
import { Building2, Pencil, Plus, Power } from "lucide-react";
import { useEffect, useState } from "react";
import type { Property } from "@/lib/types";

type FormState = {
  name: string; projectName: string; address: string; propertyCode: string;
  visitDurationMinutes: number; bufferMinutes: number; active: boolean;
};
const emptyForm: FormState = { name: "", projectName: "", address: "", propertyCode: "", visitDurationMinutes: 30, bufferMinutes: 0, active: true };

export function PropertiesManager() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [editing, setEditing] = useState<Property | null | undefined>(undefined);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const response = await fetch("/api/admin/properties", { cache: "no-store" });
    const result = await response.json();
    if (result.ok) setProperties(result.data);
    else setError(result.error);
  }
  useEffect(() => {
    let active = true;
    fetch("/api/admin/properties", { cache: "no-store" })
      .then((response) => response.json())
      .then((result) => {
        if (!active) return;
        if (result.ok) setProperties(result.data); else setError(result.error);
      });
    return () => { active = false; };
  }, []);

  function open(property: Property | null) {
    setEditing(property);
    setError("");
    setForm(property ? {
      name: property.name, projectName: property.project_name ?? "", address: property.address ?? "",
      propertyCode: property.property_code ?? "", visitDurationMinutes: property.visit_duration_minutes,
      bufferMinutes: property.buffer_minutes, active: property.active,
    } : emptyForm);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true); setError("");
    const response = await fetch(editing ? `/api/admin/properties/${editing.id}` : "/api/admin/properties", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const result = await response.json();
    setSaving(false);
    if (!result.ok) { setError(result.error); return; }
    setEditing(undefined);
    await load();
  }

  async function toggle(property: Property) {
    const response = await fetch(`/api/admin/properties/${property.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !property.active }),
    });
    const result = await response.json();
    if (!result.ok) setError(result.error); else await load();
  }

  return (
    <div className="grid gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold">Proyectos</h1><p className="mt-1 text-sm text-slate-500">Administra los proyectos disponibles para visitas.</p></div>
        <button className="button" onClick={() => open(null)}><Plus size={18} /> Nuevo proyecto</button>
      </div>
      {error && <p className="error rounded-xl border border-red-200 bg-red-50 p-4">{error}</p>}
      <section className="card overflow-hidden">
        <div className="table-wrap"><table className="data-table"><thead><tr><th>Código</th><th>Proyecto</th><th>Dirección</th><th>Duración</th><th>Margen</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>{properties.length ? properties.map((property) => <tr key={property.id}>
            <td className="font-mono">{property.property_code || "?"}</td><td className="font-semibold">{property.project_name || property.name}</td><td>{property.address || "?"}</td>
            <td>{property.visit_duration_minutes} min</td><td>{property.buffer_minutes} min</td>
            <td><span className={`badge ${property.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{property.active ? "Activo" : "Inactivo"}</span></td>
            <td><div className="flex min-w-max flex-wrap gap-2">
              <button className="button button-secondary !min-h-9 !px-3 !py-1 text-xs" onClick={() => open(property)}><Pencil size={14} /> Editar</button>
              <button className="button button-secondary !min-h-9 !px-3 !py-1 text-xs" onClick={() => toggle(property)}><Power size={14} /> {property.active ? "Desactivar" : "Activar"}</button>
              <Link className="button button-secondary !min-h-9 !px-3 !py-1 text-xs" href={`/admin/horarios?propertyId=${property.id}`}>Horarios</Link>
              <Link className="button button-secondary !min-h-9 !px-3 !py-1 text-xs" href={`/admin/reservas?propertyId=${property.id}`}>Reservas</Link>
            </div></td>
          </tr>) : <tr><td colSpan={7}><div className="grid place-items-center gap-2 py-10 text-slate-500"><Building2 size={30} /><p>No hay proyectos creados.</p></div></td></tr>}</tbody>
        </table></div>
      </section>
      {editing !== undefined && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/40 p-4">
        <form className="card my-6 w-full max-w-2xl p-6" onSubmit={save}>
          <h2 className="mb-5 text-xl font-bold">{editing ? "Editar proyecto" : "Nuevo proyecto"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Nombre del proyecto" value={form.name} required onChange={(name) => setForm({ ...form, name })} />
            <Input label="Código" value={form.propertyCode} onChange={(propertyCode) => setForm({ ...form, propertyCode })} />
            <Input label="Proyecto visible" value={form.projectName} onChange={(projectName) => setForm({ ...form, projectName })} />
            <Input label="Dirección" value={form.address} onChange={(address) => setForm({ ...form, address })} />
            <Input label="Duración (minutos)" type="number" value={String(form.visitDurationMinutes)} required onChange={(value) => setForm({ ...form, visitDurationMinutes: Number(value) })} />
            <Input label="Margen (minutos)" type="number" value={String(form.bufferMinutes)} required onChange={(value) => setForm({ ...form, bufferMinutes: Number(value) })} />
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Proyecto activo</label>
          {error && <p className="error mt-4">{error}</p>}
          <div className="mt-6 flex justify-end gap-2"><button type="button" className="button button-secondary" onClick={() => setEditing(undefined)}>Cancelar</button><button className="button" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</button></div>
        </form>
      </div>}
    </div>
  );
}

function Input({ label, value, onChange, type = "text", required }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <label className="field"><span className="label">{label}</span><input className="input" type={type} value={value} required={required} min={type === "number" ? 0 : undefined} onChange={(event) => onChange(event.target.value)} /></label>;
}
