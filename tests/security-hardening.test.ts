import { afterEach, describe, expect, it, vi } from "vitest";
import { bookingFormSchema } from "@/lib/validators/booking";
import { bookingPatchSchema } from "@/lib/validators/admin";
import { csvCell } from "@/lib/utils/csv";
import { isAllowedMutationOrigin } from "@/lib/utils/origin";
import { resolveAdminAccess } from "@/lib/supabase/auth";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("autorización administrativa", () => {
  it("bloquea anónimos y usuarios sin rol, y autoriza admin", () => {
    expect(resolveAdminAccess(null, null)).toBe("unauthenticated");
    expect(resolveAdminAccess({ id: "user" }, null)).toBe("forbidden");
    expect(resolveAdminAccess({ id: "user" }, { role: "broker" })).toBe("forbidden");
    expect(resolveAdminAccess({ id: "admin" }, { role: "admin" })).toBe("authorized");
  });

  it("rechaza mass assignment en reservas administrativas", () => {
    expect(bookingPatchSchema.safeParse({ status: "cancelled", occupied_until: "2099-01-01" }).success).toBe(false);
    expect(bookingPatchSchema.safeParse({ status: "cancelled" }).success).toBe(true);
  });
});

describe("entradas y salidas no confiables", () => {
  it("rechaza campos inesperados en reservas públicas", () => {
    const result = bookingFormSchema.safeParse({
      propertyId: "123e4567-e89b-42d3-a456-426614174000",
      date: "2026-07-06",
      time: "09:00",
      brokerName: "María González",
      brokerEmail: "maria@example.com",
      brokerPhone: "+56 9 1234 5678",
      brokerageName: "Corredora",
      attendeeCount: 1,
      notes: "",
      website: "",
      formLoadedAt: Date.now() - 5000,
      status: "completed",
    });
    expect(result.success).toBe(false);
  });

  it("neutraliza fórmulas en CSV", () => {
    expect(csvCell("=SUM(1,1)")).toBe("\"'=SUM(1,1)\"");
    expect(csvCell("+SUM(1,1)")).toBe("\"'+SUM(1,1)\"");
    expect(csvCell("texto normal")).toBe("\"texto normal\"");
  });

  it("restringe mutaciones al origen configurado", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://agenda.example.com");
    expect(isAllowedMutationOrigin(new Request("https://api.test", {
      headers: { origin: "https://agenda.example.com" },
    }))).toBe(true);
    expect(isAllowedMutationOrigin(new Request("https://api.test", {
      headers: { origin: "https://malicioso.example" },
    }))).toBe(false);
    expect(isAllowedMutationOrigin(new Request("https://api.test"))).toBe(false);
  });
});

describe("Turnstile opcional", () => {
  it("rechaza una validación inválida cuando existe secreto", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secreto-de-prueba");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: false }),
    }));
    const { verifyTurnstile } = await import("@/lib/utils/turnstile");
    await expect(verifyTurnstile("token-invalido")).resolves.toBe(false);
  });

  it("permite desarrollo local cuando Turnstile no está configurado", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const { verifyTurnstile } = await import("@/lib/utils/turnstile");
    await expect(verifyTurnstile()).resolves.toBe(true);
  });
});
