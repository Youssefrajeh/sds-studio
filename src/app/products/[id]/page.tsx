"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { classify } from "@/lib/classify";
import { CLASS_NAMES, H_STATEMENTS } from "@/lib/statements";
import { store } from "@/lib/store";
import type { Product, RawMaterial } from "@/lib/types";
import Pictogram, { pictogramName } from "@/components/Pictogram";

const EMPTY: Product = {
  id: "",
  company_id: "",
  name: "",
  product_code: "",
  recommended_use: "",
  physical_state: "Liquid",
  ph: "",
  details: { use_ranges: true, sections: {} },
  ingredients: [],
  updated_at: "",
};

export default function ProductEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const isNew = id === "new";
  const [p, setP] = useState<Product | null>(isNew ? EMPTY : null);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [pick, setPick] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    store.listMaterials().then(setMaterials);
    if (!isNew) store.getProduct(id).then((x) => (x ? setP(x) : setMsg("Product not found.")));
  }, [id, isNew]);

  const result = useMemo(() => (p ? classify(p.ingredients, materials) : null), [p, materials]);
  const byId = useMemo(() => new Map(materials.map((m) => [m.id, m])), [materials]);

  if (!p || !result) return <p className="text-gray-600">{msg ?? "Loading…"}</p>;

  const set = (patch: Partial<Product>) => setP({ ...p, ...patch });
  const setPct = (i: number, v: string) =>
    set({ ingredients: p.ingredients.map((x, j) => (j === i ? { ...x, percent_by_weight: Number(v) } : x)) });
  const remove = (i: number) => set({ ingredients: p.ingredients.filter((_, j) => j !== i) });
  const add = () => {
    if (!pick || p.ingredients.some((x) => x.raw_material_id === pick)) return;
    set({ ingredients: [...p.ingredients, { raw_material_id: pick, percent_by_weight: 0 }] });
    setPick("");
  };
  const fillWater = () => {
    const water = materials.find((m) => m.cas_number === "7732-18-5");
    if (!water) return;
    const others = p.ingredients.filter((x) => x.raw_material_id !== water.id);
    const rest = Math.round((100 - others.reduce((s, x) => s + x.percent_by_weight, 0)) * 100) / 100;
    if (rest <= 0) return;
    set({ ingredients: [...others, { raw_material_id: water.id, percent_by_weight: rest }] });
  };

  async function save(thenSds = false) {
    if (!p) return;
    if (!p.name.trim()) return setMsg("Give the product a name first.");
    setSaving(true);
    setMsg(null);
    try {
      const saved = await store.saveProduct(p);
      setP(saved);
      if (thenSds) router.push(`/products/${saved.id}/sds`);
      else {
        setMsg("Saved.");
        if (isNew) router.replace(`/products/${saved.id}`);
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function del() {
    if (!p?.id) return;
    await store.deleteProduct(p.id);
    router.replace("/products");
  }

  const available = materials.filter((m) => !p.ingredients.some((x) => x.raw_material_id === m.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/products" className="text-sm text-gray-600 hover:text-gray-900">← Products</Link>
          <h1 className="text-3xl font-bold">{p.name || "New product"}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={() => save()} disabled={saving}>Save</button>
          <button className="btn-primary" onClick={() => save(true)} disabled={saving}>Save and view SDS</button>
        </div>
      </div>
      {msg && <p className="text-sm font-medium text-gray-800" role="status">{msg}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="card space-y-4">
            <h2 className="text-lg font-semibold">Product details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="name">Product name</label>
                <input id="name" className="input" value={p.name} onChange={(e) => set({ name: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="code">Product code</label>
                <input id="code" className="input" value={p.product_code} onChange={(e) => set({ product_code: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="state">Physical state</label>
                <select id="state" className="input" value={p.physical_state} onChange={(e) => set({ physical_state: e.target.value })}>
                  <option>Liquid</option><option>Solid</option><option>Paste</option><option>Powder</option><option>Gel</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="use">Recommended use</label>
                <input id="use" className="input" value={p.recommended_use} onChange={(e) => set({ recommended_use: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="ph">pH</label>
                <input id="ph" className="input" value={p.ph} onChange={(e) => set({ ph: e.target.value })} />
              </div>
            </div>
          </section>

          <section className="card">
            <h2 className="text-lg font-semibold">Formula</h2>
            <p className="mb-4 text-sm text-gray-600">Percent by weight, from your batch sheet. The hazards update as you type.</p>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                  <th className="py-2 font-semibold">Ingredient</th>
                  <th className="w-28 py-2 font-semibold">%</th>
                  <th className="w-12 py-2"><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody>
                {p.ingredients.map((ing, i) => {
                  const m = byId.get(ing.raw_material_id);
                  return (
                    <tr key={ing.raw_material_id} className="border-b border-gray-100">
                      <td className="py-2.5 pr-3">
                        <div className="font-medium">{m?.name ?? "Unknown material"}</div>
                        <div className="text-sm text-gray-600">CAS {m?.cas_number || "—"}</div>
                      </td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          aria-label={`Percent of ${m?.name}`}
                          className="input"
                          value={ing.percent_by_weight}
                          onChange={(e) => setPct(i, e.target.value)}
                        />
                      </td>
                      <td className="py-2.5 text-right">
                        <button onClick={() => remove(i)} aria-label={`Remove ${m?.name}`} className="btn px-2 text-gray-500 hover:text-red-700">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-gray-600">Total</span>
              <span className={`font-bold ${Math.abs(result.totalPercent - 100) > 0.01 ? "text-red-700" : ""}`}>{result.totalPercent} %</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <label htmlFor="pick" className="sr-only">Add an ingredient</label>
              <select id="pick" className="input min-w-0 flex-1" value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">Add an ingredient…</option>
                {available.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} ({m.cas_number})</option>
                ))}
              </select>
              <button className="btn-secondary" onClick={add} disabled={!pick}>Add</button>
              <button className="btn-secondary" onClick={fillWater}>Fill rest with water</button>
            </div>
            <p className="mt-3 text-sm text-gray-600">
              Missing a material? <Link href="/materials" className="font-semibold text-accent">Add it from its supplier SDS</Link>.
            </p>
          </section>

          {!isNew && (
            <button onClick={del} className="text-sm font-semibold text-red-700 hover:underline">Delete this product</button>
          )}
        </div>

        <div className="space-y-6">
          <section className="card">
            <h2 className="mb-4 text-lg font-semibold">Hazard classification</h2>
            <div className="flex flex-wrap items-center gap-5">
              {result.pictograms.map((pc) => (
                <div key={pc} className="flex flex-col items-center gap-1">
                  <Pictogram code={pc} />
                  <span className="text-xs font-semibold text-gray-700">{pictogramName(pc, "en")}</span>
                </div>
              ))}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-600">Signal word</div>
                <div className={`text-3xl font-bold ${result.signalWord === "Danger" ? "text-red-700" : "text-gray-800"}`}>
                  {result.signalWord ?? "None"}
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {result.classes.length === 0 && <span className="text-sm text-gray-600">Not classified for skin or eye hazards.</span>}
              {result.classes.map((c) => (
                <span key={c.key} className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-sm text-orange-900">
                  {CLASS_NAMES[c.key].en} {c.category}
                </span>
              ))}
            </div>
            <ul className="mt-4 space-y-1.5">
              {result.hStatements.map((h) => (
                <li key={h} className="text-[15px]"><b>{h}</b> {H_STATEMENTS[h]?.en}</li>
              ))}
            </ul>
            {result.warnings.map((w) => (
              <p key={w} className="mt-4 rounded-lg bg-yellow-50 px-3 py-2 text-sm text-yellow-900">{w}</p>
            ))}
            {result.otherHazards.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-sm text-gray-700">
                {result.otherHazards.map((o, i) => (
                  <li key={i}>{o.name}: {o.category} {o.h_code && `(${o.h_code})`}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2 className="mb-1 text-lg font-semibold">How it was calculated</h2>
            <p className="mb-3 text-sm text-gray-600">Each ingredient adds its % divided by its limit. A total of 1 or more classifies the product.</p>
            <dl className="space-y-3 text-sm">
              {([
                ["skinCorr", "Skin corrosion 1", "skin_corr"],
                ["skinIrrit", "Skin irritation 2", "skin_irrit"],
                ["eyeDam", "Serious eye damage 1", "eye_dam"],
                ["eyeIrrit", "Eye irritation 2", "eye_irrit"],
              ] as const).map(([k, label, cls]) => {
                const s = result.sums[k];
                const applies = result.classes.some((c) => c.key === cls);
                return (
                  <div key={k} className="flex justify-between gap-4 border-b border-gray-100 pb-2">
                    <dt>
                      <div className="font-medium">{label}</div>
                      <div className="text-gray-600">
                        {s.parts.length ? s.parts.map((x) => `${x.name} ${x.percent} ÷ ${x.limit}`).join(" + ") : "No contributing ingredients"}
                      </div>
                    </dt>
                    <dd className="text-right">
                      <div className={`font-bold ${applies ? "text-red-700" : "text-gray-800"}`}>{s.total}</div>
                      {s.total >= 1 && !applies && <div className="text-xs text-gray-600">covered by a stronger class</div>}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
