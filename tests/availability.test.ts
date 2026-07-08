import { describe, expect, it } from "vitest";
import { generateAvailableSlots, intervalsOverlap } from "@/lib/dates/chile";
import type { AvailabilityRule, Property } from "@/lib/types";

const property: Pick<Property, "visit_duration_minutes" | "buffer_minutes"> = {
  visit_duration_minutes: 30,
  buffer_minutes: 15,
};
const rules: AvailabilityRule[] = [{
  property_id: "p1", day_of_week: 1, start_time: "09:00:00", end_time: "11:00:00", active: true,
}];

describe("generación de horarios", () => {
  it("calcula duración y margen al generar intervalos", () => {
    const slots = generateAvailableSlots({
      date: "2026-07-06", property, rules, bookings: [], blackouts: [],
      now: new Date("2026-07-01T00:00:00Z"),
    });
    expect(slots.map((slot) => slot.time)).toEqual(["09:00", "09:30", "10:00"]);
    expect(new Date(slots[0].endsAt).getTime() - new Date(slots[0].startsAt).getTime()).toBe(30 * 60_000);
  });

  it("elimina un horario cruzado con una reserva", () => {
    const slots = generateAvailableSlots({
      date: "2026-07-06", property, rules,
      bookings: [{
        starts_at: "2026-07-06T13:45:00.000Z",
        occupied_until: "2026-07-06T14:30:00.000Z",
        status: "confirmed",
      }],
      blackouts: [], now: new Date("2026-07-01T00:00:00Z"),
    });
    expect(slots.map((slot) => slot.time)).toEqual(["09:00"]);
  });

  it("considera extremos contiguos como no cruzados", () => {
    expect(intervalsOverlap(
      new Date("2026-01-01T10:00:00Z"), new Date("2026-01-01T10:45:00Z"),
      new Date("2026-01-01T10:45:00Z"), new Date("2026-01-01T11:30:00Z"),
    )).toBe(false);
  });
  it("aplica bloqueos y permite reutilizar reservas canceladas", () => {
    const withBlackout = generateAvailableSlots({
      date: "2026-07-06", property, rules, bookings: [],
      blackouts: [{
        property_id: null,
        starts_at: "2026-07-06T13:00:00.000Z",
        ends_at: "2026-07-06T13:45:00.000Z",
      }],
      now: new Date("2026-07-01T00:00:00Z"),
    });
    expect(withBlackout.map((slot) => slot.time)).toEqual(["10:00"]);

    const withCancelledBooking = generateAvailableSlots({
      date: "2026-07-06", property, rules,
      bookings: [{
        starts_at: "2026-07-06T13:00:00.000Z",
        occupied_until: "2026-07-06T13:45:00.000Z",
        status: "cancelled",
      }],
      blackouts: [], now: new Date("2026-07-01T00:00:00Z"),
    });
    expect(withCancelledBooking.map((slot) => slot.time)).toEqual(["09:00", "09:30", "10:00"]);
  });

  it("genera bloques cada 30 minutos hasta el tope de las 20:00", () => {
    const slots = generateAvailableSlots({
      date: "2026-07-06",
      property: { visit_duration_minutes: 30, buffer_minutes: 0 },
      rules: [{ property_id: "p1", day_of_week: 1, start_time: "19:00:00", end_time: "20:30:00", active: true }],
      bookings: [],
      blackouts: [],
      now: new Date("2026-07-01T00:00:00Z"),
    });

    expect(slots.map((slot) => slot.time)).toEqual(["19:00", "19:30", "20:00"]);
  });

});
