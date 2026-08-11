import { describe, expect, it } from "vitest";
import { chileDateTimeToUtc, formatChileCalendarDateTime, formatChileDateTime } from "@/lib/dates/chile";

describe("zona horaria America/Santiago", () => {
  it("convierte una fecha de invierno chileno a UTC", () => {
    expect(chileDateTimeToUtc("2026-07-03", "15:30").toISOString()).toBe("2026-07-03T19:30:00.000Z");
  });

  it("aplica automáticamente el horario de verano", () => {
    expect(chileDateTimeToUtc("2026-01-10", "15:30").toISOString()).toBe("2026-01-10T18:30:00.000Z");
  });

  it("muestra locale chileno y formato de 24 horas", () => {
    expect(formatChileDateTime("2026-07-03T19:30:00.000Z")).toContain("15:30");
  });

  it("entrega al calendario la hora local chilena sin desfase UTC", () => {
    expect(formatChileCalendarDateTime("2026-07-10T17:00:00.000Z")).toBe("2026-07-10T13:00:00");
  });
});
