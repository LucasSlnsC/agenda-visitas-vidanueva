import { describe, expect, it } from "vitest";
import { getProjectVisitInstructions } from "@/lib/emails/project-visit-instructions";

describe("instrucciones de visita por proyecto", () => {
  it("entrega departamentos y candado para AltaNova", () => {
    expect(getProjectVisitInstructions({ name: "Altanova, Macul", project_name: "Altanova, Macul", property_code: "ALTANOVA-MACUL" })).toEqual({
      projectName: "AltaNova",
      apartments: "301 y 302",
      lockCode: "1515",
    });
  });

  it("entrega departamentos y candado para Terranova", () => {
    expect(getProjectVisitInstructions({ name: "Terranova La Florida", project_name: "Terranova La Florida", property_code: "TERRANOVA-LF" })).toEqual({
      projectName: "Terranova",
      apartments: "314 y 315",
      lockCode: "3131",
    });
  });

  it("entrega departamentos y candado para Vistanova II", () => {
    expect(getProjectVisitInstructions({ name: "Vistanova 2, Santiago", project_name: "Vistanova 2, Santiago", property_code: "VISTANOVA2-STGO" })).toEqual({
      projectName: "Vistanova II",
      apartments: "410 y 409",
      lockCode: "5547",
    });
  });
});
