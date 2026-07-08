import { describe, expect, it } from "vitest";
import { bookingFormSchema } from "@/lib/validators/booking";

const valid = {
  propertyId: "123e4567-e89b-12d3-a456-426614174000",
  date: "2026-07-06",
  time: "09:00",
  brokerName: "María González",
  brokerEmail: "maria@example.com",
  brokerPhone: "+56 9 1234 5678",
  brokerageName: "Corredora Centro",
  attendeeCount: 2,
  notes: "",
  website: "",
  formLoadedAt: Date.now() - 5000,
};

describe("validación del formulario de reserva", () => {
  it("acepta datos válidos", () => {
    expect(bookingFormSchema.safeParse(valid).success).toBe(true);
  });

  it("rechaza correo y teléfono inválidos", () => {
    expect(bookingFormSchema.safeParse({ ...valid, brokerEmail: "correo-malo" }).success).toBe(false);
    expect(bookingFormSchema.safeParse({ ...valid, brokerPhone: "123" }).success).toBe(false);
  });

  it("rechaza el honeypot y campos excesivos", () => {
    expect(bookingFormSchema.safeParse({ ...valid, website: "spam.example" }).success).toBe(false);
    expect(bookingFormSchema.safeParse({ ...valid, notes: "x".repeat(1001) }).success).toBe(false);
  });
});
