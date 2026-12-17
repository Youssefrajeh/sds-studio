import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, prescribedRange } from "../src/lib/classify.ts";
import { LIBRARY } from "../src/lib/library.ts";

const id = (name: string) => {
  const m = LIBRARY.find((x) => x.name.startsWith(name));
  if (!m) throw new Error(`No library material starting with ${name}`);
  return m.id;
};
const mix = (parts: [string, number][]) =>
  classify(parts.map(([n, p]) => ({ raw_material_id: id(n), percent_by_weight: p })), LIBRARY);
const water = (pct: number): [string, number] => ["Water", Math.round((100 - pct) * 1000) / 1000];

test("water only is not classified", () => {
  const r = mix([["Water", 100]]);
  assert.equal(r.signalWord, null);
  assert.deepEqual(r.classes, []);
});

test("sodium hydroxide 3 % is Skin Corrosion 1 (Health Canada: corrosive at 2 %)", () => {
  const r = mix([["Sodium hydroxide", 3], water(3)]);
  assert.equal(r.classes.find((c) => c.key === "skin_corr")?.category, "1");
  assert.deepEqual(r.hStatements, ["H314"]);
  assert.equal(r.signalWord, "Danger");
  assert.deepEqual(r.pictograms, ["GHS05"]);
});

test("sodium hydroxide 0.8 % is a skin and eye irritant only", () => {
  const r = mix([["Sodium hydroxide", 0.8], water(0.8)]);
  assert.deepEqual(r.hStatements, ["H315", "H319"]);
  assert.equal(r.classes.find((c) => c.key === "eye_irrit")?.category, "2A");
  assert.equal(r.signalWord, "Warning");
  assert.deepEqual(r.pictograms, ["GHS07"]);
});

test("sodium hydroxide 0.3 % is not classified", () => {
  assert.equal(mix([["Sodium hydroxide", 0.3], water(0.3)]).signalWord, null);
});

test("sub-categories are kept when every corrosive ingredient has one", () => {
  const corr1A = {
    ...LIBRARY[0], id: "x", name: "Test corrosive",
    hazards: [{ hazard_class: "skin_corr" as const, category: "1A", h_code: "H314", concentration_limit: null }],
  };
  const r = classify([{ raw_material_id: "x", percent_by_weight: 10 }], [corr1A]);
  assert.equal(r.classes.find((c) => c.key === "skin_corr")?.category, "1A");
});

test("SLES 12 % gives eye damage 1 and skin irritation 2", () => {
  const r = mix([["Sodium laureth", 12], water(12)]);
  assert.deepEqual(r.hStatements, ["H315", "H318"]);
  assert.equal(r.signalWord, "Danger");
});

test("SLES 2 % gives eye irritation 2A only", () => {
  assert.deepEqual(mix([["Sodium laureth", 2], water(2)]).hStatements, ["H319"]);
});

test("citric acid: eye irritant only at 30 % or more (Health Canada)", () => {
  assert.equal(mix([["Citric acid", 20], water(20)]).signalWord, null);
  assert.deepEqual(mix([["Citric acid", 30], water(30)]).hStatements, ["H319"]);
});

test("additivity across ingredients: two eye irritants at 6 % each", () => {
  const r = mix([["Sodium carbonate", 6], ["Tetrasodium EDTA", 6], water(12)]);
  assert.deepEqual(r.hStatements, ["H319"]);
});

test("bleach at 5 % NaOCl: eye damage and skin irritation, not corrosive (Health Canada)", () => {
  const r = mix([["Sodium hypochlorite", 5], water(5)]);
  assert.deepEqual(r.hStatements, ["H315", "H318"]);
  assert.ok(!r.classes.some((c) => c.key === "skin_corr"));
});

test("hydrochloric acid limits (Health Canada)", () => {
  assert.deepEqual(mix([["Hydrochloric acid", 20], water(20)]).hStatements, ["H314"]);
  assert.deepEqual(mix([["Hydrochloric acid", 10], water(10)]).hStatements, ["H315", "H318"]);
  assert.deepEqual(mix([["Hydrochloric acid", 4], water(4)]).hStatements, ["H315", "H319"]);
});

test("acetic acid: corrosive above 20 %, eye damage below that", () => {
  assert.deepEqual(mix([["Acetic acid", 25], water(25)]).hStatements, ["H314"]);
  assert.deepEqual(mix([["Acetic acid", 10], water(10)]).hStatements, ["H318"]);
});

test("hydrogen peroxide 7 %: eye damage only (Health Canada: 6 %)", () => {
  assert.deepEqual(mix([["Hydrogen peroxide", 7], water(7)]).hStatements, ["H318"]);
});

test("preservative at 0.0015 % is flagged for review (skin sensitizer)", () => {
  const r = mix([["CMIT/MIT", 0.0015], water(0.0015)]);
  assert.ok(r.otherHazards.some((o) => o.h_code === "H317"));
});

test("warns when the formula does not add up to 100 %", () => {
  assert.equal(mix([["Water", 90]]).warnings.length, 1);
});

test("other hazards are flagged for review", () => {
  const r = mix([["Isopropyl alcohol", 20], water(20)]);
  assert.ok(r.otherHazards.some((o) => o.h_code === "H225"));
});

test("library ids are unique and every H-code has wording", async () => {
  const { H_STATEMENTS } = await import("../src/lib/statements.ts");
  assert.equal(new Set(LIBRARY.map((m) => m.id)).size, LIBRARY.length);
  for (const m of LIBRARY) for (const h of m.hazards) if (h.h_code) assert.ok(H_STATEMENTS[h.h_code], `${m.name}: ${h.h_code}`);
});

test("prescribed concentration ranges", () => {
  assert.equal(prescribedRange(3), "1 – 5");
  assert.equal(prescribedRange(12), "7 – 13");
  assert.equal(prescribedRange(88), "80 – 100");
});
