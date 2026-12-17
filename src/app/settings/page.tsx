"use client";

import { useEffect, useState } from "react";
import { store } from "@/lib/store";
import type { Company } from "@/lib/types";

const FIELDS: { k: keyof Company; label: string; type?: string }[] = [
  { k: "name", label: "Company name" },
  { k: "address", label: "Street address" },
  { k: "city", label: "City" },
  { k: "province", label: "Province" },
  { k: "phone", label: "Phone", type: "tel" },
  { k: "emergency_phone", label: "24-hour emergency phone", type: "tel" },
  { k: "email", label: "Email", type: "email" },
];

export default function SettingsPage() {
  const [c, setC] = useState<Company | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    store.getCompany().then(setC);
  }, []);

  if (!c) return <p className="text-gray-600">Loading…</p>;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!c) return;
    try {
      setC(await store.saveCompany(c));
      setMsg("Saved.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not save.");
    }
  }

  return (
    <form onSubmit={save} className="card mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Company</h1>
        <p className="text-gray-600">This appears in section 1 of every SDS as the supplier.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.k} className={f.k === "name" || f.k === "address" ? "sm:col-span-2" : ""}>
            <label className="label" htmlFor={f.k}>{f.label}</label>
            <input id={f.k} type={f.type ?? "text"} className="input" value={(c[f.k] as string) ?? ""} onChange={(e) => setC({ ...c, [f.k]: e.target.value })} />
          </div>
        ))}
      </div>
      {msg && <p className="text-sm font-medium" role="status">{msg}</p>}
      <button className="btn-primary">Save</button>
    </form>
  );
}
