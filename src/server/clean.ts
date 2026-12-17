import "server-only";
import type { Company, HazardRow, Product, RawMaterial } from "@/lib/types";
import { HttpError } from "./auth";

// Builds documents from request bodies field by field, so a client can never
// set company_id, _id or MongoDB operators.

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const CLASSES = new Set(["skin_corr", "skin_irrit", "eye_dam", "eye_irrit", "other"]);

export function cleanCompany(b: Partial<Company>) {
  return {
    name: str(b.name, 200) || "My company",
    address: str(b.address),
    city: str(b.city, 100),
    province: str(b.province, 50),
    phone: str(b.phone, 50),
    emergency_phone: str(b.emergency_phone, 50),
    email: str(b.email, 200),
  };
}

function cleanHazard(h: Partial<HazardRow>): HazardRow {
  if (!CLASSES.has(String(h.hazard_class))) throw new HttpError(400, "Unknown hazard class.");
  const limit = h.concentration_limit == null || (h.concentration_limit as unknown) === "" ? null : num(h.concentration_limit);
  if (limit != null && (limit <= 0 || limit > 100)) throw new HttpError(400, "Concentration limits must be between 0 and 100 %.");
  return {
    hazard_class: h.hazard_class as HazardRow["hazard_class"],
    category: str(h.category, 100),
    h_code: h.h_code ? str(h.h_code, 20) : null,
    concentration_limit: limit,
  };
}

export function cleanMaterial(b: Partial<RawMaterial>) {
  const name = str(b.name, 200).trim();
  if (!name) throw new HttpError(400, "Name is required.");
  return {
    name,
    cas_number: str(b.cas_number, 30),
    supplier_name: str(b.supplier_name, 200),
    supplier_sds_url: str(b.supplier_sds_url, 1000),
    source: (["supplier", "pubchem", "echa", "manual"].includes(String(b.source)) ? b.source : "supplier") as RawMaterial["source"],
    reference: "",
    hazards: (Array.isArray(b.hazards) ? b.hazards : []).slice(0, 50).map(cleanHazard),
  };
}

export function cleanProduct(b: Partial<Product>) {
  const name = str(b.name, 200).trim();
  if (!name) throw new HttpError(400, "Give the product a name first.");
  const ingredients = (Array.isArray(b.ingredients) ? b.ingredients : []).slice(0, 200).map((i) => {
    const pct = num(i.percent_by_weight);
    if (pct < 0 || pct > 100) throw new HttpError(400, "Percentages must be between 0 and 100.");
    return { raw_material_id: str(i.raw_material_id, 100), percent_by_weight: pct };
  });
  const d = (b.details ?? {}) as Product["details"];
  const sections: Record<string, string> = {};
  for (const [k, v] of Object.entries(d.sections ?? {})) {
    if (/^\d{1,2}_(en|fr)$/.test(k)) sections[k] = str(v, 10000);
  }
  return {
    name,
    product_code: str(b.product_code, 100),
    recommended_use: str(b.recommended_use),
    physical_state: str(b.physical_state, 50) || "Liquid",
    ph: str(b.ph, 20),
    details: { use_ranges: !!d.use_ranges, sections },
    ingredients,
  };
}
