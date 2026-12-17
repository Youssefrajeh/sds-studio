import { randomUUID } from "node:crypto";
import { getDb, out } from "@/server/db";
import { handle, requireSession } from "@/server/auth";
import { cleanMaterial } from "@/server/clean";
import { LIBRARY } from "@/lib/library";
import type { RawMaterial } from "@/lib/types";

// The shared library lives in code; the database holds each company's own materials.
export const GET = handle(async () => {
  const s = await requireSession();
  const own = await (await getDb()).collection("raw_materials").find({ company_id: s.companyId }).sort({ name: 1 }).toArray();
  return Response.json([...LIBRARY, ...own.map((d) => out<RawMaterial>(d)!)]);
});

export const POST = handle(async (req: Request) => {
  const s = await requireSession();
  const body = await req.json();
  const fields = cleanMaterial(body);
  const id = typeof body.id === "string" && body.id && !body.id.startsWith("00000000-") ? body.id : randomUUID();
  await (await getDb())
    .collection("raw_materials")
    .replaceOne({ _id: id as never, company_id: s.companyId }, { ...fields, company_id: s.companyId }, { upsert: true });
  return Response.json({ id, company_id: s.companyId, ...fields });
});
