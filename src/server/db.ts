import "server-only";
import { MongoClient, type Db } from "mongodb";

// One MongoClient per server process. In development, keep it on globalThis so
// hot reloads reuse the connection pool instead of opening a new one each time.

/** Read at request time, so a variable added in the host's settings is picked up on the next deploy or restart. */
export const dbConfigured = () => !!process.env.MONGODB_URI?.trim();

const g = globalThis as unknown as { _sdsMongo?: Promise<MongoClient>; _sdsIndexes?: Promise<void> };

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI?.trim().replace(/^"|"$/g, "");
  if (!uri) throw new Error("MONGODB_URI is not set");
  g._sdsMongo ??= new MongoClient(uri, { appName: "sds-studio", maxPoolSize: 10, serverSelectionTimeoutMS: 10000 }).connect();
  try {
    const db = (await g._sdsMongo).db(process.env.MONGODB_DB || "sds_studio");
    g._sdsIndexes ??= ensureIndexes(db);
    await g._sdsIndexes;
    return db;
  } catch (e) {
    // Let the next request try again (e.g. after the IP is added to the Atlas access list).
    g._sdsMongo = undefined;
    g._sdsIndexes = undefined;
    throw e;
  }
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("raw_materials").createIndex({ company_id: 1, name: 1 }),
    db.collection("products").createIndex({ company_id: 1, updated_at: -1 }),
    db.collection("sds_documents").createIndex({ product_id: 1, version: 1, language: 1 }, { unique: true }),
  ]);
}

/** Documents use string ids as _id; the app works with `id`. */
export function out<T>(doc: Record<string, unknown> | null): T | null {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return { id: _id, ...rest } as T;
}
