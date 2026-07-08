import { describe, expect, it } from "vitest";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const initialMigrationPath = path.join(root, "supabase", "migrations", "202607030001_initial_schema.sql");
const hardeningMigrationPath = path.join(root, "supabase", "migrations", "202607040001_security_hardening.sql");

async function collectRoutes(directory: string): Promise<string[]> {
  const sources: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) sources.push(...await collectRoutes(target));
    else if (entry.name === "route.ts") sources.push(await readFile(target, "utf8"));
  }
  return sources;
}

describe("seguridad y migraciones", () => {
  it("mantiene las claves privadas fuera de componentes cliente", async () => {
    const clientFiles: string[] = [];
    async function walk(directory: string) {
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        const target = path.join(directory, entry.name);
        if (entry.isDirectory()) await walk(target);
        else if (/\.(ts|tsx)$/.test(entry.name)) {
          const source = await readFile(target, "utf8");
          if (/^["']use client["'];/m.test(source)) clientFiles.push(source);
        }
      }
    }
    for (const folder of ["app", "components", "lib"]) await walk(path.join(root, folder));
    const bundle = clientFiles.join("\n");
    expect(bundle).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(bundle).not.toContain("EMAILJS_PRIVATE_KEY");
    expect(bundle).not.toContain("TURNSTILE_SECRET_KEY");
  });

  it("protege todas las rutas administrativas con sesión y rol", async () => {
    const routes = await collectRoutes(path.join(root, "app", "api", "admin"));
    expect(routes.length).toBeGreaterThan(0);
    routes.forEach((source) => expect(source).toContain("requireAdminApi()"));
  });

  it("exige origen válido en toda mutación", async () => {
    const routes = [
      ...await collectRoutes(path.join(root, "app", "api", "admin")),
      ...await collectRoutes(path.join(root, "app", "api", "public")),
      ...await collectRoutes(path.join(root, "app", "api", "auth")),
    ];
    const mutations = routes.filter((source) => /export async function (POST|PUT|PATCH|DELETE)/.test(source));
    expect(mutations.length).toBeGreaterThan(0);
    mutations.forEach((source) => expect(source).toContain("isAllowedMutationOrigin(request)"));
  });

  it("no usa select global en rutas públicas", async () => {
    const routes = await collectRoutes(path.join(root, "app", "api", "public"));
    routes.forEach((source) => expect(source).not.toContain('.select("*")'));
  });

  it("impide cruces, ignora canceladas y contempla bloqueos globales", async () => {
    const sql = await readFile(initialMigrationPath, "utf8");
    expect(sql).toContain("constraint bookings_no_overlap exclude using gist");
    expect(sql).toContain("tstzrange(starts_at, occupied_until, '[)') with &&");
    expect(sql).toContain("where (status <> 'cancelled')");
    expect(sql).toContain("(pb.property_id is null or pb.property_id = p_property_id)");
  });

  it("revoca acceso anónimo a tablas sensibles", async () => {
    const sql = await readFile(hardeningMigrationPath, "utf8");
    for (const table of ["profiles", "properties", "availability_rules", "property_blackouts", "bookings", "booking_audit_logs"]) {
      expect(sql).toContain(`revoke all on table public.${table} from anon`);
    }
    expect(sql).toContain("to service_role");
    expect(sql).toContain("bookings_no_overlap");
  });

  it("incluye los tres proyectos VidaNueva", async () => {
    const sql = await readFile(
      path.join(root, "supabase", "migrations", "202607030002_vida_nueva_projects.sql"),
      "utf8",
    );
    expect(sql).toContain("Terranova La Florida");
    expect(sql).toContain("Vistanova 2, Santiago");
    expect(sql).toContain("Altanova, Macul");
  });
  it("configura cabeceras y cliente service-role solo de servidor", async () => {
    const nextConfig = await readFile(path.join(root, "next.config.ts"), "utf8");
    for (const header of [
      "Content-Security-Policy",
      "X-Content-Type-Options",
      "Referrer-Policy",
      "X-Frame-Options",
      "Permissions-Policy",
      "Strict-Transport-Security",
    ]) {
      expect(nextConfig).toContain(header);
    }
    expect(nextConfig).toContain("isProduction ? [] : [\"'unsafe-eval'\"]");

    const service = await readFile(path.join(root, "lib", "supabase", "service.ts"), "utf8");
    expect(service).toContain('import "server-only"');
    expect(service).toContain("detectSessionInUrl: false");

    const gitignore = await readFile(path.join(root, ".gitignore"), "utf8");
    for (const secretFile of [".env.local", ".env.production.local", ".dev.vars", ".dev.vars.*", ".wrangler"]) {
      expect(gitignore).toContain(secretFile);
    }
  });

});