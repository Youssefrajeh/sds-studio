"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DEMO_MODE, supabase } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const step = useSearchParams().get("step");
  const [chosen, setMode] = useState<"signin" | "signup" | "company" | null>(null);
  const mode = chosen ?? (step === "company" ? "company" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [company, setCompany] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (DEMO_MODE) router.replace("/products");
  }, [router]);

  async function afterAuth() {
    const sb = supabase();
    const { data } = await sb.auth.getUser();
    if (!data.user) return setMsg("Check your email to confirm your account, then sign in.");
    const { data: row } = await sb.from("users").select("company_id").eq("id", data.user.id).maybeSingle();
    if (row) router.replace("/products");
    else setMode("company");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabase();
    try {
      if (mode === "company") {
        const { error } = await sb.rpc("create_company", { company_name: company });
        if (error) throw error;
        router.replace("/settings");
      } else {
        const { error } =
          mode === "signin"
            ? await sb.auth.signInWithPassword({ email, password })
            : await sb.auth.signUp({ email, password });
        if (error) throw error;
        await afterAuth();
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
        <h1 className="text-2xl font-bold">
          {mode === "signin" ? "Sign in" : mode === "signup" ? "Create your account" : "Your company"}
        </h1>
        {mode === "company" ? (
          <div>
            <label className="label" htmlFor="company">Company name (shown on your SDSs)</label>
            <input id="company" className="input" required value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
        ) : (
          <>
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
            </div>
          </>
        )}
        {msg && <p className="text-sm text-red-700" role="alert">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Continue"}
        </button>
        {mode !== "company" && (
          <p className="text-center text-sm text-gray-600">
            {mode === "signin" ? "New here? " : "Already have an account? "}
            <button type="button" className="font-semibold text-accent" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        )}
      </form>
    </div>
  );
}
