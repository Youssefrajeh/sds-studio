"use client";

import { useEffect, useState } from "react";
import { store } from "@/lib/store";
import type { HazardClassKey, HazardRow, RawMaterial } from "@/lib/types";

const CLASS_OPTIONS: { key: HazardClassKey; label: string; cats: string[]; h: string }[] = [
  { key: "skin_corr", label: "Skin corrosion", cats: ["1A", "1B", "1C"], h: "H314" },
  { key: "skin_irrit", label: "Skin irritation", cats: ["2"], h: "H315" },
  { key: "eye_dam", label: "Serious eye damage", cats: ["1"], h: "H318" },
  { key: "eye_irrit", label: "Eye irritation", cats: ["2"], h: "H319" },
  { key: "other", label: "Other hazard (review by hand)", cats: [], h: "" },
];

const blank = (): RawMaterial => ({
  id: "",
  company_id: null,
  name: "",
  cas_number: "",
  supplier_name: "",
  supplier_sds_url: "",
  source: "supplier",
  hazards: [],
});

export default function MaterialsPage() {
  const [list, setList] = useState<RawMaterial[]>([]);
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<RawMaterial | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const reload = () => store.listMaterials().then(setList);
  useEffect(() => {
    reload();
  }, []);

  const shown = list.filter((m) => `${m.name} ${m.cas_number}`.toLowerCase().includes(q.toLowerCase()));

  async function save() {
    if (!edit) return;
    if (!edit.name.trim()) return setMsg("Name is required.");
    try {
      await store.saveMaterial(edit);
      setEdit(null);
      setMsg("Saved.");
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not save.");
    }
  }

  const setRow = (i: number, patch: Partial<HazardRow>) =>
    edit && setEdit({ ...edit, hazards: edit.hazards.map((r, j) => (j === i ? { ...r, ...patch } : r)) });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Raw materials</h1>
          <p className="text-gray-600">
            Enter each material once, from its supplier&apos;s SDS. Library items are shared starting points: those marked
            Health Canada use its WHMIS assessments, the rest are typical supplier data. Always check them against your
            supplier&apos;s SDS.
          </p>
        </div>
        <button className="btn-primary" onClick={() => { setEdit(blank()); setMsg(null); }}>New material</button>
      </div>
      {msg && <p className="text-sm font-medium" role="status">{msg}</p>}

      {edit && (
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold">{edit.id ? "Edit material" : "New material"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="m-name">Chemical name</label>
              <input id="m-name" className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="m-cas">CAS number</label>
              <input id="m-cas" className="input" placeholder="1310-73-2" value={edit.cas_number} onChange={(e) => setEdit({ ...edit, cas_number: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="m-sup">Supplier</label>
              <input id="m-sup" className="input" value={edit.supplier_name} onChange={(e) => setEdit({ ...edit, supplier_name: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="m-url">Link to supplier SDS</label>
              <input id="m-url" className="input" value={edit.supplier_sds_url} onChange={(e) => setEdit({ ...edit, supplier_sds_url: e.target.value })} />
            </div>
          </div>

          <div>
            <h3 className="mb-1 font-semibold">Hazard classes (section 2 of the supplier SDS)</h3>
            <p className="mb-3 text-sm text-gray-600">
              Add a row per class. If the supplier gives a specific concentration limit, enter it; otherwise leave it blank.
            </p>
            <div className="space-y-2">
              {edit.hazards.map((r, i) => {
                const opt = CLASS_OPTIONS.find((o) => o.key === r.hazard_class)!;
                return (
                  <div key={i} className="grid gap-2 rounded-lg border border-gray-200 p-3 sm:grid-cols-[1.4fr_1fr_0.8fr_0.9fr_auto]">
                    <select aria-label="Hazard class" className="input" value={r.hazard_class}
                      onChange={(e) => {
                        const o = CLASS_OPTIONS.find((x) => x.key === e.target.value)!;
                        setRow(i, { hazard_class: o.key, category: o.cats[0] ?? "", h_code: o.h || null });
                      }}>
                      {CLASS_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                    </select>
                    {opt.cats.length ? (
                      <select aria-label="Category" className="input" value={r.category} onChange={(e) => setRow(i, { category: e.target.value })}>
                        {opt.cats.map((c) => <option key={c}>{c}</option>)}
                      </select>
                    ) : (
                      <input aria-label="Hazard description" placeholder="e.g. Flammable liquid 2" className="input" value={r.category} onChange={(e) => setRow(i, { category: e.target.value })} />
                    )}
                    <input aria-label="H-code" placeholder="H-code" className="input" value={r.h_code ?? ""} onChange={(e) => setRow(i, { h_code: e.target.value || null })} />
                    <input aria-label="Specific concentration limit, percent" placeholder="Limit %" type="number" step="0.1" className="input"
                      value={r.concentration_limit ?? ""} onChange={(e) => setRow(i, { concentration_limit: e.target.value ? Number(e.target.value) : null })} />
                    <button className="btn-secondary" onClick={() => setEdit({ ...edit, hazards: edit.hazards.filter((_, j) => j !== i) })}>Remove</button>
                  </div>
                );
              })}
            </div>
            <button className="btn-secondary mt-3" onClick={() =>
              setEdit({ ...edit, hazards: [...edit.hazards, { hazard_class: "skin_irrit", category: "2", h_code: "H315", concentration_limit: null }] })}>
              Add hazard class
            </button>
          </div>

          <div className="flex gap-2">
            <button className="btn-primary" onClick={save}>Save material</button>
            <button className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button>
          </div>
        </section>
      )}

      <div className="card overflow-x-auto p-0">
        <div className="p-4">
          <label htmlFor="q" className="sr-only">Search materials</label>
          <input id="q" className="input max-w-sm" placeholder="Search by name or CAS" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <table className="w-full min-w-[640px] text-left text-[15px]">
          <thead className="border-y border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-600">
            <tr>
              <th className="px-4 py-2 font-semibold">Name</th>
              <th className="px-4 py-2 font-semibold">CAS</th>
              <th className="px-4 py-2 font-semibold">Hazards</th>
              <th className="px-4 py-2 font-semibold">Source</th>
              <th className="px-4 py-2"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((m) => (
              <tr key={m.id} className="border-b border-gray-100">
                <td className="px-4 py-2.5 font-medium">{m.name}</td>
                <td className="px-4 py-2.5 text-gray-700">{m.cas_number}</td>
                <td className="px-4 py-2.5 text-gray-700">
                  {m.hazards.length ? [...new Set(m.hazards.map((h) => h.h_code ?? h.category))].join(", ") : "None"}
                </td>
                <td className="px-4 py-2.5 text-gray-700">
                  {m.company_id ? (
                    "Yours"
                  ) : m.reference ? (
                    <a href={m.reference} target="_blank" rel="noreferrer" className="font-medium text-accent hover:underline">
                      Health Canada
                    </a>
                  ) : (
                    "Typical supplier data"
                  )}
                </td>
                <td className="px-4 py-2.5 text-right">
                  {m.company_id && (
                    <button className="font-semibold text-accent" onClick={() => setEdit(m)}>Edit</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
