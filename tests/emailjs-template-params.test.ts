import { describe, expect, it } from "vitest";
import { buildEmailJsTemplateParams } from "@/lib/emails/emailjs-params";

describe("parámetros EmailJS", () => {
  const booking = {
    brokerName: "Juan Pérez",
    brokerEmail: "juan@broker.cl",
    brokerPhone: "+56 9 1234 5678",
    brokerageName: "Broker Centro",
    attendeeCount: 2,
    notes: "Cliente interesado",
    startsAt: "2026-07-10T13:00:00.000Z",
    property: {
      name: "Altanova, Macul",
      project_name: "Altanova, Macul",
      address: "Macul",
      property_code: "ALTANOVA-MACUL",
    },
  };

  it("incluye destinatario admin, broker y datos de visita", () => {
    const params = buildEmailJsTemplateParams(booking, "njerez@vidanueva.cl");

    expect(params.admin.to_email).toBe("njerez@vidanueva.cl");
    expect(params.broker.to_email).toBe("juan@broker.cl");
    expect(params.broker.project_name).toBe("AltaNova");
    expect(params.broker.apartments).toBe("301 y 302");
    expect(params.broker.lock_code).toBe("1515");
    expect(params.admin.broker_phone).toBe("+56 9 1234 5678");
    expect(params.admin.notes).toBe("Cliente interesado");
  });
});
