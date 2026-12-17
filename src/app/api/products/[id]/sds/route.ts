import { getDb } from "@/server/db";
import { handle, HttpError, requireSession } from "@/server/auth";

type Ctx = { params: Promise<{ id: string }> };

async function ownProduct(companyId: string, id: string) {
  const db = await getDb();
  if (!(await db.collection("products").findOne({ _id: id as never, company_id: companyId }, { projection: { _id: 1 } })))
    throw new HttpError(404, "Product not found.");
  return db;
}

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const s = await requireSession();
  const { id } = await ctx.params;
  const db = await ownProduct(s.companyId, id);
  const docs = await db.collection("sds_documents").find({ product_id: id }, { projection: { _id: 0 } }).sort({ version: 1 }).toArray();
  return Response.json(docs);
});

// Issues the next version in English and French. The server picks the version number.
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const s = await requireSession();
  const { id } = await ctx.params;
  const db = await ownProduct(s.companyId, id);
  const { signal_word, classification } = await req.json();
  const last = await db.collection("sds_documents").find({ product_id: id }).sort({ version: -1 }).limit(1).next();
  const version = (last?.version ?? 0) + 1;
  const issued_at = new Date().toISOString();
  const docs = (["en", "fr"] as const).map((language) => ({
    product_id: id, version, language, issued_at,
    signal_word: typeof signal_word === "string" ? signal_word.slice(0, 20) : null,
    classification: classification ?? null,
  }));
  await db.collection("sds_documents").insertMany(docs);
  // insertMany adds an _id to each document; leave it out of the response.
  return Response.json(docs.map((d) => ({ ...d, _id: undefined })));
});
