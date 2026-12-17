import { randomUUID } from "node:crypto";
import { getDb, out } from "@/server/db";
import { handle, requireSession } from "@/server/auth";
import { cleanProduct } from "@/server/clean";
import type { Product } from "@/lib/types";

export const GET = handle(async () => {
  const s = await requireSession();
  const docs = await (await getDb()).collection("products").find({ company_id: s.companyId }).sort({ updated_at: -1 }).toArray();
  return Response.json(docs.map((d) => out<Product>(d)));
});

export const POST = handle(async (req: Request) => {
  const s = await requireSession();
  const body = await req.json();
  const fields = cleanProduct(body);
  const id = typeof body.id === "string" && body.id ? body.id : randomUUID();
  const doc = { ...fields, company_id: s.companyId, updated_at: new Date().toISOString() };
  await (await getDb()).collection("products").replaceOne({ _id: id as never, company_id: s.companyId }, doc, { upsert: true });
  return Response.json({ id, ...doc });
});
