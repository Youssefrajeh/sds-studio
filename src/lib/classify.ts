// Mixture classification for skin corrosion/irritation and serious eye
// damage/eye irritation, using the additivity method of the GHS (chapters
// 3.2 and 3.3), which Canada's Hazardous Products Regulations (Part 8)
// follow. Specific concentration limits (SCLs) replace the generic limits.
//
// For each target class, every relevant ingredient contributes
// concentration / limit. The mixture is classified when the sum is >= 1.
//
//   Skin Corr 1  : corrosive ingredients, generic limit 5 %
//   Skin Irrit 2 : corrosive ingredients 1 %, skin irritants 10 %
//   Eye Dam 1    : corrosive or eye-damaging ingredients, 3 %
//   Eye Irrit 2  : corrosive or eye-damaging ingredients 1 %, eye irritants 10 %

import type { HazardClassKey, HazardRow, Ingredient, RawMaterial } from "./types";

export type Pictogram = "GHS05" | "GHS07";

export interface ClassResult {
  key: Exclude<HazardClassKey, "other">;
  category: string;
  h_code: string;
}

export interface Contribution {
  name: string;
  percent: number;
  limit: number;
}

export interface Classification {
  classes: ClassResult[];
  hStatements: string[];
  pStatements: string[];
  signalWord: "Danger" | "Warning" | null;
  pictograms: Pictogram[];
  sums: Record<"skinCorr" | "skinIrrit" | "eyeDam" | "eyeIrrit", { total: number; parts: Contribution[] }>;
  otherHazards: { name: string; category: string; h_code: string | null }[];
  hazardousIngredients: { material: RawMaterial; percent: number }[];
  totalPercent: number;
  warnings: string[];
}

const rows = (m: RawMaterial, cls: HazardClassKey) => m.hazards.filter((r) => r.hazard_class === cls);
const limitOf = (r: HazardRow | undefined) => r?.concentration_limit ?? null;
const isCorrosive = (m: RawMaterial) => rows(m, "skin_corr").length > 0;
const isEyeDamaging = (m: RawMaterial) => isCorrosive(m) || rows(m, "eye_dam").length > 0;

/** Ingredients below this level are not considered (GHS cut-off). */
const CUT_OFF = 0.1;

function additivity(
  items: { m: RawMaterial; c: number }[],
  pick: (m: RawMaterial) => number | null,
) {
  const parts: Contribution[] = [];
  let total = 0;
  for (const { m, c } of items) {
    const limit = pick(m);
    if (limit == null || c < CUT_OFF) continue;
    total += c / limit;
    parts.push({ name: m.name, percent: c, limit });
  }
  return { total: Math.round(total * 1000) / 1000, parts };
}

export function classify(ingredients: Ingredient[], materials: RawMaterial[]): Classification {
  const byId = new Map(materials.map((m) => [m.id, m]));
  const items = ingredients
    .map((i) => ({ m: byId.get(i.raw_material_id), c: Number(i.percent_by_weight) || 0 }))
    .filter((x): x is { m: RawMaterial; c: number } => !!x.m && x.c > 0);

  const warnings: string[] = [];
  const totalPercent = Math.round(items.reduce((s, x) => s + x.c, 0) * 100) / 100;
  if (Math.abs(totalPercent - 100) > 0.01) warnings.push(`Formula adds up to ${totalPercent} %, not 100 %.`);

  // --- Skin corrosion, category 1 ---
  const skinCorr = additivity(items, (m) => {
    const r = rows(m, "skin_corr");
    if (!r.length) return null;
    const limits = r.map(limitOf).filter((x): x is number => x != null);
    return limits.length ? Math.min(...limits) : 5;
  });
  const corr = skinCorr.total >= 1;

  let corrCat = "1";
  if (corr) {
    const s1A = additivity(items, (m) => {
      const r = rows(m, "skin_corr").find((x) => x.category === "1A");
      return r ? (limitOf(r) ?? 5) : null;
    });
    const s1B = additivity(items, (m) => {
      const r = rows(m, "skin_corr");
      const a = r.find((x) => x.category === "1A");
      const b = r.find((x) => x.category === "1B");
      if (!a && !b) return null;
      return limitOf(b) ?? limitOf(a) ?? 5;
    });
    // Sub-categories are only given when every corrosive ingredient has one.
    // WHMIS data (e.g. Health Canada assessments) often give plain Category 1.
    const plain = items.some(({ m, c }) => c >= CUT_OFF && rows(m, "skin_corr").some((r) => r.category === "1"));
    corrCat = plain ? "1" : s1A.total >= 1 ? "1A" : s1B.total >= 1 ? "1B" : "1C";
  }

  // --- Skin irritation, category 2 ---
  const skinIrrit = additivity(items, (m) => {
    const r = rows(m, "skin_irrit")[0];
    if (isCorrosive(m)) return limitOf(r) ?? 1;
    if (r) return limitOf(r) ?? 10;
    return null;
  });
  const irrit = !corr && skinIrrit.total >= 1;

  // --- Serious eye damage, category 1 ---
  const eyeDam = additivity(items, (m) => {
    if (!isEyeDamaging(m)) return null;
    return limitOf(rows(m, "eye_dam")[0]) ?? 3;
  });
  const dam = corr || eyeDam.total >= 1;

  // --- Eye irritation, category 2 ---
  const eyeIrrit = additivity(items, (m) => {
    const r = rows(m, "eye_irrit")[0];
    if (isEyeDamaging(m)) return limitOf(r) ?? 1;
    if (r) return limitOf(r) ?? 10;
    return null;
  });
  const eIrrit = !dam && eyeIrrit.total >= 1;

  const classes: ClassResult[] = [];
  if (corr) classes.push({ key: "skin_corr", category: corrCat, h_code: "H314" });
  if (irrit) classes.push({ key: "skin_irrit", category: "2", h_code: "H315" });
  if (dam) classes.push({ key: "eye_dam", category: "1", h_code: "H318" });
  if (eIrrit) classes.push({ key: "eye_irrit", category: "2A", h_code: "H319" });

  // H314 already covers eye damage, so H318 is not repeated with it.
  const hStatements = classes.map((c) => c.h_code).filter((c, _, all) => !(c === "H318" && all.includes("H314")));

  const p = new Set<string>();
  if (corr) ["P260", "P264", "P280", "P301+P330+P331", "P303+P361+P353", "P305+P351+P338", "P310", "P405", "P501"].forEach((x) => p.add(x));
  if (dam && !corr) ["P264", "P280", "P305+P351+P338", "P310"].forEach((x) => p.add(x));
  if (irrit) ["P264", "P280", "P302+P352", "P332+P313"].forEach((x) => p.add(x));
  if (eIrrit) ["P264", "P280", "P305+P351+P338", "P337+P313"].forEach((x) => p.add(x));
  const order = ["P260", "P264", "P280", "P301+P330+P331", "P302+P352", "P303+P361+P353", "P305+P351+P338", "P310", "P332+P313", "P337+P313", "P405", "P501"];
  const pStatements = order.filter((x) => p.has(x));

  const pictograms: Pictogram[] = [];
  if (corr || dam) pictograms.push("GHS05");
  else if (irrit || eIrrit) pictograms.push("GHS07");

  const signalWord = corr || dam ? "Danger" : irrit || eIrrit ? "Warning" : null;

  // Flag every other hazard present, at any level: sensitizers matter well below 1 %.
  const otherHazards = items.flatMap(({ m }) =>
    rows(m, "other").map((r) => ({ name: m.name, category: r.category, h_code: r.h_code })),
  );
  if (otherHazards.length)
    warnings.push("Some ingredients have other hazards (shown below) that this version does not classify yet. Review them before issuing the SDS.");

  const hazardousIngredients = items
    .filter(({ m }) => m.hazards.length > 0)
    .map(({ m, c }) => ({ material: m, percent: c }))
    .sort((a, b) => b.percent - a.percent);

  return {
    classes,
    hStatements,
    pStatements,
    signalWord,
    pictograms,
    sums: { skinCorr, skinIrrit, eyeDam, eyeIrrit },
    otherHazards,
    hazardousIngredients,
    totalPercent,
    warnings,
  };
}

/** Prescribed concentration ranges, Hazardous Products Regulations s. 4.2.1(3). */
export const PRESCRIBED_RANGES: [number, number][] = [
  [0.1, 1], [0.5, 1.5], [1, 5], [3, 7], [5, 10], [7, 13], [10, 30],
  [15, 40], [30, 60], [45, 70], [60, 80], [65, 85], [80, 100],
];

export function prescribedRange(percent: number): string {
  const r = PRESCRIBED_RANGES.find(([lo, hi]) => percent >= lo && percent <= hi);
  return r ? `${r[0]} – ${r[1]}` : `${percent}`;
}
