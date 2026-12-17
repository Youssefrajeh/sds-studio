"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [company, setCompany] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "signin") {
        await api("/api/auth/login", { method: "POST", body: { email, password } });
        router.replace("/products");
      } else {
        await api("/api/auth/signup", { method: "POST", body: { email, password, company } });
        router.replace("/settings");
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={submit} className="card space-y-4">
        <h1 className="text-2xl font-bold">{mode === "signin" ? "Sign in" : "Create your account"}</h1>
        {mode === "signup" && (
          <div>
            <label className="label" htmlFor="company">Company name (shown on your SDSs)</label>
            <input id="company" className="input" required value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            minLength={8}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            className="input"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "signup" && <p className="mt-1 text-sm text-gray-600">At least 8 characters.</p>}
        </div>
        {msg && <p className="text-sm text-red-700" role="alert">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>
        <p className="text-center text-sm text-gray-600">
          {mode === "signin" ? "New here? " : "Already have an account? "}
          <button type="button" className="font-semibold text-accent" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(null); }}>
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </form>
    </div>
  );
}
