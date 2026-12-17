"use client";

// Data access. When the server has MONGODB_URI set, the app talks to its own
// API routes (src/app/api), which read and write MongoDB for the signed-in
// company. Without it the app runs in demo mode and keeps everything in this
// browser's localStorage.

import { LIBRARY } from "./library";
import type { Company, Product, RawMaterial, SdsRecord } from "./types";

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
  issueSds(productId: string, data: Pick<SdsRecord, "signal_word" | "classification">): Promise<SdsRecord[]>;
}

const uuid = () => crypto.randomUUID();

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
  async issueSds(productId, data) {
    const db = load();
    const version = Math.max(0, ...db.sds.filter((s) => s.product_id === productId).map((s) => s.version)) + 1;
    const issued_at = new Date().toISOString();
    const recs: SdsRecord[] = (["en", "fr"] as const).map((language) => ({ product_id: productId, version, language, issued_at, ...data }));
    db.sds.push(...recs);
    save(db);
    return recs;
  },
};

// ---------------- API (MongoDB on the server) ----------------

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(path, {
    method: init?.method ?? "GET",
    headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

const apiStore: Store = {
  getCompany: () => api<Company>("/api/company"),
  saveCompany: (c) => api<Company>("/api/company", { method: "PUT", body: c }),
  listMaterials: () => api<RawMaterial[]>("/api/materials"),
  saveMaterial: (m) => api<RawMaterial>("/api/materials", { method: "POST", body: m }),
  listProducts: () => api<Product[]>("/api/products"),
  getProduct: (id) => api<Product>(`/api/products/${encodeURIComponent(id)}`).catch((e) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }),
  saveProduct: (p) => api<Product>("/api/products", { method: "POST", body: p }),
  deleteProduct: async (id) => {
    await api(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  listSds: (id) => api<SdsRecord[]>(`/api/products/${encodeURIComponent(id)}/sds`),
  issueSds: (id, data) => api<SdsRecord[]>(`/api/products/${encodeURIComponent(id)}/sds`, { method: "POST", body: data }),
};

// ---------------- mode ----------------

export interface AppConfig {
  mode: "db" | "demo";
  signedIn: boolean;
}

let configPromise: Promise<AppConfig> | null = null;
/** Asks the server once whether a database is set up and the user is signed in. */
export function getConfig(refresh = false) {
  if (refresh) configPromise = null;
  configPromise ??= api<{ db: boolean; signedIn: boolean }>("/api/config")
    .then((r): AppConfig => ({ mode: r.db ? "db" : "demo", signedIn: r.signedIn }))
    .catch((): AppConfig => ({ mode: "demo", signedIn: false }));
  return configPromise;
}

export const getMode = async () => (await getConfig()).mode;

const pick = async () => ((await getMode()) === "db" ? apiStore : localStore);

export const store: Store = {
  getCompany: async () => (await pick()).getCompany(),
  saveCompany: async (c) => (await pick()).saveCompany(c),
  listMaterials: async () => (await pick()).listMaterials(),
  saveMaterial: async (m) => (await pick()).saveMaterial(m),
  listProducts: async () => (await pick()).listProducts(),
  getProduct: async (id) => (await pick()).getProduct(id),
  saveProduct: async (p) => (await pick()).saveProduct(p),
  deleteProduct: async (id) => (await pick()).deleteProduct(id),
  listSds: async (id) => (await pick()).listSds(id),
  issueSds: async (id, d) => (await pick()).issueSds(id, d),
};
