"use client";

// Data access. With Supabase keys in .env.local the app uses the database
// (and Row Level Security keeps each company's data private). Without keys it
// runs in demo mode and keeps everything in this browser's localStorage.

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { LIBRARY } from "./library";
import type { Company, Product, RawMaterial, SdsRecord } from "./types";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const DEMO_MODE = !URL_ || !KEY;

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!client) client = createBrowserClient(URL_!, KEY!);
  return client;
}

export interface Store {
  getCompany(): Promise<Company | null>;
  saveCompany(c: Company): Promise<Company>;
  listMaterials(): Promise<RawMaterial[]>;
  saveMaterial(m: RawMaterial): Promise<RawMaterial>;
  listProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | null>;
  saveProduct(p: Product): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  listSds(productId: string): Promise<SdsRecord[]>;
  addSds(r: SdsRecord): Promise<void>;
}

const uuid = () => crypto.randomUUID();
export const newId = uuid;

// ---------------- demo mode (localStorage) ----------------

interface LocalDb {
  company: Company;
  materials: RawMaterial[];
  products: Product[];
  sds: SdsRecord[];
}

const KEY_LS = "sds-studio-demo-v1";

function sampleDb(): LocalDb {
  const company: Company = {
    id: "demo-company",
    name: "[YOUR COMPANY NAME]",
    address: "[STREET ADDRESS]",
    city: "London",
    province: "ON",
    phone: "[PHONE]",
    emergency_phone: "[24-HOUR EMERGENCY PHONE]",
    email: "[EMAIL]",
  };
  const product: Product = {
    id: "demo-product-1",
    company_id: company.id,
    name: "All-Purpose Cleaner Concentrate",
    product_code: "APC-100",
    recommended_use: "Hard surface cleaner, industrial use",
    physical_state: "Liquid",
    ph: "13",
    details: { use_ranges: true, sections: {} },
    ingredients: [
      { raw_material_id: LIBRARY[1].id, percent_by_weight: 3 },
      { raw_material_id: LIBRARY[3].id, percent_by_weight: 12 },
      { raw_material_id: LIBRARY[0].id, percent_by_weight: 85 },
    ],
    updated_at: new Date().toISOString(),
  };
  return { company, materials: [], products: [product], sds: [] };
}

function load(): LocalDb {
  try {
    const raw = localStorage.getItem(KEY_LS);
    if (raw) return JSON.parse(raw) as LocalDb;
  } catch {}
  const db = sampleDb();
  save(db);
  return db;
}
function save(db: LocalDb) {
  try {
    localStorage.setItem(KEY_LS, JSON.stringify(db));
  } catch {}
}

const localStore: Store = {
  async getCompany() {
    return load().company;
  },
  async saveCompany(c) {
    const db = load();
    db.company = c;
    save(db);
    return c;
  },
  async listMaterials() {
    return [...LIBRARY, ...load().materials];
  },
  async saveMaterial(m) {
    const db = load();
    const mat = { ...m, id: m.id || uuid(), company_id: db.company.id };
    db.materials = [...db.materials.filter((x) => x.id !== mat.id), mat];
    save(db);
    return mat;
  },
  async listProducts() {
    return load().products.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },
  async getProduct(id) {
    return load().products.find((p) => p.id === id) ?? null;
  },
  async saveProduct(p) {
    const db = load();
    const prod = { ...p, id: p.id || uuid(), company_id: db.company.id, updated_at: new Date().toISOString() };
    db.products = [...db.products.filter((x) => x.id !== prod.id), prod];
    save(db);
    return prod;
  },
  async deleteProduct(id) {
    const db = load();
    db.products = db.products.filter((p) => p.id !== id);
    save(db);
  },
  async listSds(productId) {
    return load().sds.filter((s) => s.product_id === productId);
  },
  async addSds(r) {
    const db = load();
    db.sds.push(r);
    save(db);
  },
};

// ---------------- Supabase ----------------

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

async function companyId(): Promise<string> {
  const sb = supabase();
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error("Not signed in");
  const row = check(await sb.from("users").select("company_id").eq("id", data.user.id).maybeSingle());
  if (!row) throw new Error("No company yet");
  return (row as { company_id: string }).company_id;
}

type MatRow = Omit<RawMaterial, "hazards"> & { hazard_classes: RawMaterial["hazards"] };
type ProdRow = Omit<Product, "ingredients"> & { product_ingredients: Product["ingredients"] };

const dbStore: Store = {
  async getCompany() {
    const sb = supabase();
    const id = await companyId().catch(() => null);
    if (!id) return null;
    return check(await sb.from("companies").select("*").eq("id", id).single()) as Company;
  },
  async saveCompany(c) {
    const { id, ...rest } = c;
    return check(await supabase().from("companies").update(rest).eq("id", id).select().single()) as Company;
  },
  async listMaterials() {
    const rows = check(
      await supabase()
        .from("raw_materials")
        .select("*, hazard_classes(hazard_class, category, h_code, concentration_limit)")
        .order("name"),
    ) as MatRow[];
    return rows.map(({ hazard_classes, ...m }) => ({ ...m, hazards: hazard_classes ?? [] }));
  },
  async saveMaterial(m) {
    const sb = supabase();
    const company_id = await companyId();
    const { hazards, ...rest } = m;
    const saved = check(
      await sb.from("raw_materials").upsert({ ...rest, id: m.id || uuid(), company_id }).select().single(),
    ) as RawMaterial;
    check(await sb.from("hazard_classes").delete().eq("raw_material_id", saved.id));
    if (hazards.length)
      check(await sb.from("hazard_classes").insert(hazards.map((h) => ({ ...h, raw_material_id: saved.id }))));
    return { ...saved, hazards };
  },
  async listProducts() {
    const rows = check(
      await supabase()
        .from("products")
        .select("*, product_ingredients(raw_material_id, percent_by_weight)")
        .order("updated_at", { ascending: false }),
    ) as ProdRow[];
    return rows.map(({ product_ingredients, ...p }) => ({ ...p, ingredients: product_ingredients ?? [] }));
  },
  async getProduct(id) {
    const row = check(
      await supabase()
        .from("products")
        .select("*, product_ingredients(raw_material_id, percent_by_weight)")
        .eq("id", id)
        .maybeSingle(),
    ) as ProdRow | null;
    if (!row) return null;
    const { product_ingredients, ...p } = row;
    return { ...p, ingredients: product_ingredients ?? [] };
  },
  async saveProduct(p) {
    const sb = supabase();
    const company_id = await companyId();
    const { ingredients, ...rest } = p;
    const saved = check(
      await sb
        .from("products")
        .upsert({ ...rest, id: p.id || uuid(), company_id, updated_at: new Date().toISOString() })
        .select()
        .single(),
    ) as Product;
    check(await sb.from("product_ingredients").delete().eq("product_id", saved.id));
    if (ingredients.length)
      check(await sb.from("product_ingredients").insert(ingredients.map((i) => ({ ...i, product_id: saved.id }))));
    return { ...saved, ingredients };
  },
  async deleteProduct(id) {
    check(await supabase().from("products").delete().eq("id", id));
  },
  async listSds(productId) {
    return check(
      await supabase().from("sds_documents").select("*").eq("product_id", productId).order("version"),
    ) as SdsRecord[];
  },
  async addSds(r) {
    check(await supabase().from("sds_documents").insert(r));
  },
};

export const store: Store = DEMO_MODE ? localStore : dbStore;
