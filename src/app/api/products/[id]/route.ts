import { getDb, out } from "@/server/db";
import { handle, HttpError, requireSession } from "@/server/auth";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const s = await requireSession();
  const { id } = await ctx.params;
  const doc = await (await getDb()).collection("products").findOne({ _id: id as never, company_id: s.companyId });
  if (!doc) throw new HttpError(404, "Product not found.");
  return Response.json(out(doc));
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const s = await requireSession();
  const { id } = await ctx.params;
  const db = await getDb();
  const res = await db.collection("products").deleteOne({ _id: id as never, company_id: s.companyId });
  if (res.deletedCount) await db.collection("sds_documents").deleteMany({ product_id: id });
  return Response.json({ ok: true });
});
