export type Lang = "en" | "fr";

export type HazardClassKey = "skin_corr" | "skin_irrit" | "eye_dam" | "eye_irrit" | "other";

export interface HazardRow {
  hazard_class: HazardClassKey;
  /** "1A" | "1B" | "1C" | "1" | "2", or free text for "other" (e.g. "Flammable liquid 2") */
  category: string;
  h_code: string | null;
  /** Specific concentration limit in % (null = use the generic GHS limit) */
  concentration_limit: number | null;
}

export interface RawMaterial {
  id: string;
  company_id: string | null; // null = shared library
  name: string;
  cas_number: string;
  supplier_name: string;
  supplier_sds_url: string;
  source: "supplier" | "pubchem" | "echa" | "manual" | "health_canada" | "typical";
  /** Link to the source of the classification (e.g. a Health Canada assessment). */
  reference?: string;
  hazards: HazardRow[];
}

export interface Ingredient {
  raw_material_id: string;
  percent_by_weight: number;
}

export interface ProductDetails {
  emergency_phone?: string;
  use_ranges?: boolean; // show prescribed concentration ranges in section 3
  sections?: Record<string, string>; // free text for sections 5, 6, 7, 9 to 16
}

export interface Product {
  id: string;
  company_id: string;
  name: string;
  product_code: string;
  recommended_use: string;
  physical_state: string;
  ph: string;
  details: ProductDetails;
  ingredients: Ingredient[];
  updated_at: string;
}

export interface Company {
  id: string;
  name: string;
  address: string;
  city: string;
  province: string;
  phone: string;
  emergency_phone: string;
  email: string;
}

export interface SdsRecord {
  product_id: string;
  version: number;
  language: Lang;
  signal_word: string | null;
  classification: unknown;
  issued_at: string;
}
