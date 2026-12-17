import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, prescribedRange } from "../src/lib/classify.ts";
import { LIBRARY } from "../src/lib/library.ts";

const id = (name: string) => LIBRARY.find((m) => m.name.startsWith(name))!.id;
const mix = (parts: [string, number][]) =>
  classify(parts.map(([n, p]) => ({ raw_material_id: id(n), percent_by_weight: p })), LIBRARY);

test("water only is not classified", () => {
  const r = mix([["Water", 100]]);
  assert.equal(r.signalWord, null);
  assert.deepEqual(r.classes, []);
});

test("sodium hydroxide 6 % is Skin Corr 1A", () => {
  const r = mix([["Sodium hydroxide", 6], ["Water", 94]]);
  assert.equal(r.classes.find((c) => c.key === "skin_corr")?.category, "1A");
  assert.deepEqual(r.hStatements, ["H314"]);
  assert.equal(r.signalWord, "Danger");
  assert.deepEqual(r.pictograms, ["GHS05"]);
});

test("sodium hydroxide 3 % is Skin Corr 1B (specific limit 2 %)", () => {
  const r = mix([["Sodium hydroxide", 3], ["Water", 97]]);
  assert.equal(r.classes.find((c) => c.key === "skin_corr")?.category, "1B");
});

test("sodium hydroxide 1 % is skin and eye irritant only", () => {
  const r = mix([["Sodium hydroxide", 1], ["Water", 99]]);
  assert.deepEqual(r.hStatements, ["H315", "H319"]);
  assert.equal(r.signalWord, "Warning");
  assert.deepEqual(r.pictograms, ["GHS07"]);
});

test("sodium hydroxide 0.3 % is not classified", () => {
  assert.equal(mix([["Sodium hydroxide", 0.3], ["Water", 99.7]]).signalWord, null);
});

test("SLES 12 % gives eye damage 1 and skin irritation 2", () => {
  const r = mix([["Sodium laureth", 12], ["Water", 88]]);
  assert.deepEqual(r.hStatements, ["H315", "H318"]);
  assert.equal(r.signalWord, "Danger");
});

test("SLES 2 % gives eye irritation 2 only", () => {
  const r = mix([["Sodium laureth", 2], ["Water", 98]]);
  assert.deepEqual(r.hStatements, ["H319"]);
});

test("additivity across ingredients: two eye irritants at 6 % each", () => {
  const r = mix([["Citric acid", 6], ["Sodium carbonate", 6], ["Water", 88]]);
  assert.deepEqual(r.hStatements, ["H319"]);
});

test("citric acid 6 % alone is below the 10 % limit", () => {
  assert.equal(mix([["Citric acid", 6], ["Water", 94]]).signalWord, null);
});

test("warns when the formula does not add up to 100 %", () => {
  assert.equal(mix([["Water", 90]]).warnings.length, 1);
});

test("other hazards are flagged for review", () => {
  const r = mix([["Isopropyl alcohol", 20], ["Water", 80]]);
  assert.ok(r.otherHazards.some((o) => o.h_code === "H225"));
});

test("prescribed concentration ranges", () => {
  assert.equal(prescribedRange(3), "1 – 5");
  assert.equal(prescribedRange(12), "7 – 13");
  assert.equal(prescribedRange(88), "80 – 100");
});
