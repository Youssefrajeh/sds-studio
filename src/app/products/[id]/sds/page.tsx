"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { classify, prescribedRange } from "@/lib/classify";
import { CLASS_NAMES, H_STATEMENTS, P_STATEMENTS, SECTION_TITLES, tx } from "@/lib/statements";
import { store } from "@/lib/store";
import type { Company, Lang, Product, RawMaterial, SdsRecord } from "@/lib/types";
import Pictogram from "@/components/Pictogram";

const L = {
  en: {
    title: "Safety Data Sheet", product: "Product identifier", code: "Product code", use: "Recommended use",
    supplier: "Supplier", emergency: "Emergency telephone", prepared: "Date of preparation", classification: "Classification",
    signal: "Signal word", hazard: "Hazard statements", precaution: "Precautionary statements", none: "Not classified.",
    other: "Other hazards needing review", ingredient: "Chemical name", cas: "CAS number", conc: "Concentration (%)",
    noHaz: "No hazardous ingredients above the cut-off.", rangeNote: "Concentrations are given as prescribed ranges (HPR s. 4.2.1).",
    todo: "[TO BE COMPLETED]", state: "Physical state", version: "Version", revision: "Date of last revision",
    edit: "Edit section text", done: "Done", print: "Print / save PDF", issue: "Issue new version", issued: "Issued version",
    disclaimer: "The supplier is responsible for the accuracy of this SDS.",
  },
  fr: {
    title: "Fiche de données de sécurité", product: "Identificateur de produit", code: "Code du produit", use: "Usage recommandé",
    supplier: "Fournisseur", emergency: "Numéro de téléphone d'urgence", prepared: "Date de préparation", classification: "Classification",
    signal: "Mention d'avertissement", hazard: "Mentions de danger", precaution: "Conseils de prudence", none: "Non classé.",
    other: "Autres dangers à vérifier", ingredient: "Nom chimique", cas: "Numéro CAS", conc: "Concentration (%)",
    noHaz: "Aucun ingrédient dangereux au-dessus du seuil.", rangeNote: "Les concentrations sont indiquées par plages prescrites (RPD art. 4.2.1).",
    todo: "[À COMPLÉTER]", state: "État physique", version: "Version", revision: "Date de la dernière révision",
    edit: "Modifier le texte", done: "Terminé", print: "Imprimer / PDF", issue: "Émettre une nouvelle version", issued: "Version émise",
    disclaimer: "Le fournisseur est responsable de l'exactitude de cette FDS.",
  },
};

const SIGNAL_FR: Record<string, string> = { Danger: "Danger", Warning: "Attention" };
const STATE_FR: Record<string, string> = { Liquid: "Liquide", Solid: "Solide", Paste: "Pâte", Powder: "Poudre", Gel: "Gel" };

export default function SdsPage() {
  const { id } = useParams<{ id: string }>();
  const [lang, setLang] = useState<Lang>("en");
  const [p, setP] = useState<Product | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [history, setHistory] = useState<SdsRecord[]>([]);
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([store.getProduct(id), store.getCompany(), store.listMaterials(), store.listSds(id)]).then(
      ([prod, c, m, h]) => {
        setP(prod);
        setCompany(c);
        setMaterials(m);
        setHistory(h);
      },
    );
  }, [id]);

  const r = useMemo(() => (p ? classify(p.ingredients, materials) : null), [p, materials]);
  if (!p || !r) return <p className="text-gray-600">Loading…</p>;

  const t = L[lang];
  const version = history.length ? Math.max(...history.map((h) => h.version)) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const signal = r.signalWord ? (lang === "fr" ? SIGNAL_FR[r.signalWord] : r.signalWord) : null;
  const P = (codes: string[]) => codes.filter((c) => r.pStatements.includes(c)).map((c) => tx(P_STATEMENTS, c, lang));

  // Default text for sections built from the classification. The user can overwrite any section.
  const defaults: Record<number, string> = {
    4: P(["P301+P330+P331", "P302+P352", "P303+P361+P353", "P305+P351+P338", "P310", "P332+P313", "P337+P313"]).join("\n"),
    7: P(["P260", "P264", "P405"]).join("\n"),
    8: P(["P280"]).join("\n"),
    13: P(["P501"]).join("\n"),
  };
  const key = (n: number) => `${n}_${lang}`;
  const sectionText = (n: number) => p.details.sections?.[key(n)] ?? defaults[n] ?? "";
  const setSection = (n: number, v: string) =>
    setP({ ...p, details: { ...p.details, sections: { ...(p.details.sections ?? {}), [key(n)]: v } } });

  async function finishEditing() {
    if (!p) return;
    const saved = await store.saveProduct(p);
    setP(saved);
    setEditing(false);
  }

  async function issue() {
    if (!r) return;
    const v = version + 1;
    const recs: SdsRecord[] = (["en", "fr"] as Lang[]).map((language) => ({
      product_id: id,
      version: v,
      language,
      signal_word: r.signalWord,
      classification: { classes: r.classes, hStatements: r.hStatements, pStatements: r.pStatements },
      issued_at: new Date().toISOString(),
    }));
    for (const rec of recs) await store.addSds(rec);
    setHistory([...history, ...recs]);
    setMsg(`Version ${v} issued in English and French.`);
  }

  const issuedDate = history.length ? history[history.length - 1].issued_at.slice(0, 10) : today;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={`/products/${id}`} className="text-sm text-gray-600 hover:text-gray-900">← {p.name}</Link>
          <h1 className="text-3xl font-bold">{t.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Language" className="flex rounded-lg border border-gray-300 bg-white p-1">
            {(["en", "fr"] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={`min-h-9 rounded-md px-3 text-sm font-semibold ${lang === l ? "bg-ink text-white" : "text-gray-700"}`}
              >
                {l === "en" ? "English" : "Français"}
              </button>
            ))}
          </div>
          <button className="btn-secondary" onClick={() => (editing ? finishEditing() : setEditing(true))}>{editing ? t.done : t.edit}</button>
          <button className="btn-secondary" onClick={() => window.print()}>{t.print}</button>
          <button className="btn-primary" onClick={issue}>{t.issue}</button>
        </div>
      </div>
      {msg && <p className="no-print text-sm font-medium text-green-800" role="status">{msg}</p>}
      {r.warnings.map((w) => (
        <p key={w} className="no-print rounded-lg bg-yellow-50 px-3 py-2 text-sm text-yellow-900">{w}</p>
      ))}

      <article lang={lang} className="mx-auto max-w-[850px] bg-white p-10 text-[14px] leading-relaxed shadow-sm print:p-0 print:shadow-none">
        <header className="mb-6 flex items-start justify-between gap-6 border-b-2 border-ink pb-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-600">{t.title} · WHMIS 2015</div>
            <div className="text-2xl font-bold">{p.name}</div>
          </div>
          <div className="text-right text-xs text-gray-700">
            {t.version} {version || "—"}<br />{t.revision}: {issuedDate}
          </div>
        </header>

        <Section n={1} lang={lang}>
          <Row k={t.product} v={p.name} />
          <Row k={t.code} v={p.product_code || t.todo} />
          <Row k={t.use} v={p.recommended_use || t.todo} />
          <Row k={t.supplier} v={company ? `${company.name}, ${company.address}, ${company.city} (${company.province}) · ${company.phone}` : t.todo} />
          <Row k={t.emergency} v={company?.emergency_phone || t.todo} />
        </Section>

        <Section n={2} lang={lang}>
          <h4 className="font-semibold">{t.classification}</h4>
          {r.classes.length ? (
            <ul className="mb-3 list-disc pl-5">
              {r.classes.map((c) => <li key={c.key}>{CLASS_NAMES[c.key][lang]} – {lang === "fr" ? "catégorie" : "Category"} {c.category}</li>)}
            </ul>
          ) : <p className="mb-3">{t.none}</p>}
          {r.pictograms.length > 0 && (
            <div className="mb-3 flex gap-3">{r.pictograms.map((pc) => <Pictogram key={pc} code={pc} size={80} lang={lang} />)}</div>
          )}
          {signal && <Row k={t.signal} v={signal} bold />}
          {r.hStatements.length > 0 && (
            <>
              <h4 className="mt-3 font-semibold">{t.hazard}</h4>
              <ul>{r.hStatements.map((h) => <li key={h}><b>{h}</b> {tx(H_STATEMENTS, h, lang)}</li>)}</ul>
            </>
          )}
          {r.pStatements.length > 0 && (
            <>
              <h4 className="mt-3 font-semibold">{t.precaution}</h4>
              <ul>{r.pStatements.map((c) => <li key={c}><b>{c}</b> {tx(P_STATEMENTS, c, lang)}</li>)}</ul>
            </>
          )}
          {r.otherHazards.length > 0 && (
            <p className="no-print mt-3 rounded bg-yellow-50 p-2 text-yellow-900">
              {t.other}: {r.otherHazards.map((o) => `${o.name} (${o.h_code ?? o.category})`).join(", ")}
            </p>
          )}
        </Section>

        <Section n={3} lang={lang}>
          {r.hazardousIngredients.length ? (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-gray-300">
                  <th className="py-1.5 pr-3 font-semibold">{t.ingredient}</th>
                  <th className="py-1.5 pr-3 font-semibold">{t.cas}</th>
                  <th className="py-1.5 font-semibold">{t.conc}</th>
                </tr>
              </thead>
              <tbody>
                {r.hazardousIngredients.map(({ material, percent }) => (
                  <tr key={material.id} className="border-b border-gray-100">
                    <td className="py-1.5 pr-3">{material.name}</td>
                    <td className="py-1.5 pr-3">{material.cas_number}</td>
                    <td className="py-1.5">{p.details.use_ranges ? prescribedRange(percent) : percent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p>{t.noHaz}</p>}
          {p.details.use_ranges && r.hazardousIngredients.length > 0 && <p className="mt-2 text-xs text-gray-600">{t.rangeNote}</p>}
          {editing && (
            <label className="no-print mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!p.details.use_ranges}
                onChange={(e) => setP({ ...p, details: { ...p.details, use_ranges: e.target.checked } })}
              />
              Show concentrations as prescribed ranges
            </label>
          )}
        </Section>

        {Array.from({ length: 13 }, (_, i) => i + 4).map((n) => (
          <Section key={n} n={n} lang={lang}>
            {n === 9 && <Row k={t.state} v={lang === "fr" ? STATE_FR[p.physical_state] ?? p.physical_state : p.physical_state} />}
            {n === 9 && p.ph && <Row k="pH" v={p.ph} />}
            {editing ? (
              <textarea
                aria-label={`${SECTION_TITLES[n - 1][lang]}`}
                className="input no-print min-h-20"
                value={sectionText(n)}
                onChange={(e) => setSection(n, e.target.value)}
              />
            ) : (
              <p className="whitespace-pre-line">{sectionText(n) || (n === 9 ? "" : t.todo)}</p>
            )}
            {n === 16 && <p className="mt-2">{t.prepared}: {issuedDate} · {t.version} {version || "—"}<br />{t.disclaimer}</p>}
          </Section>
        ))}
      </article>

      {history.length > 0 && (
        <section className="no-print card mx-auto max-w-[850px]">
          <h2 className="mb-2 font-semibold">{t.issued}</h2>
          <ul className="text-sm text-gray-700">
            {[...new Set(history.map((h) => h.version))].map((v) => {
              const h = history.find((x) => x.version === v)!;
              return <li key={v}>{t.version} {v} · {h.issued_at.slice(0, 10)} · {h.signal_word ?? "—"}</li>;
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function Section({ n, lang, children }: { n: number; lang: Lang; children: React.ReactNode }) {
  return (
    <section className="mb-5 break-inside-avoid">
      <h3 className="mb-2 bg-gray-100 px-2 py-1 font-bold">
        {lang === "fr" ? "Section" : "Section"} {n}. {SECTION_TITLES[n - 1][lang]}
      </h3>
      <div className="px-2">{children}</div>
    </section>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className="grid grid-cols-[200px_minmax(0,1fr)] gap-3 py-0.5">
      <div className="text-gray-600">{k}</div>
      <div className={bold ? "font-bold" : ""}>{v}</div>
    </div>
  );
}
