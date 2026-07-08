import type { BookingStatus } from "@/lib/types";

const config: Record<BookingStatus, { label: string; className: string }> = {
  confirmed: { label: "Confirmada", className: "bg-blue-50 text-blue-700" },
  cancelled: { label: "Cancelada", className: "bg-red-50 text-red-700" },
  completed: { label: "Realizada", className: "bg-emerald-50 text-emerald-700" },
  no_show: { label: "No asistió", className: "bg-amber-50 text-amber-800" },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const item = config[status];
  return <span className={`badge ${item.className}`}>{item.label}</span>;
}
