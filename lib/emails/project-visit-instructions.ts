import type { Property } from "@/lib/types";

export interface ProjectVisitInstructions {
  projectName: string;
  apartments: string;
  lockCode: string;
}

function normalize(value: string | null | undefined): string {
  return (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function getProjectVisitInstructions(
  property: Pick<Property, "name" | "project_name" | "property_code">,
): ProjectVisitInstructions | null {
  const source = normalize(`${property.project_name || ""} ${property.name || ""} ${property.property_code || ""}`);

  if (source.includes("altanova")) {
    return { projectName: "AltaNova", apartments: "301 y 302", lockCode: "1515" };
  }
  if (source.includes("terranova")) {
    return { projectName: "Terranova", apartments: "314 y 315", lockCode: "3131" };
  }
  if (source.includes("vistanova")) {
    return { projectName: "Vistanova II", apartments: "410 y 409", lockCode: "5547" };
  }

  return null;
}
