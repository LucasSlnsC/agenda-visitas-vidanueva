"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, Loader2 } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }),
      });
      const result = await response.json() as { ok: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setError(result.error || "Correo o contraseña incorrectos.");
        return;
      }
      router.replace("/admin/dashboard");
      router.refresh();
    } catch {
      setError("No fue posible iniciar sesión. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <div className="field"><label className="label" htmlFor="email">Correo</label><input className="input" id="email" name="email" type="email" autoComplete="email" maxLength={160} required /></div>
      <div className="field"><label className="label" htmlFor="password">Contraseña</label><input className="input" id="password" name="password" type="password" autoComplete="current-password" minLength={8} maxLength={200} required /></div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" type="submit" disabled={loading}>{loading ? <Loader2 className="animate-spin" size={18} /> : <LockKeyhole size={18} />} Ingresar</button>
    </form>
  );
}
