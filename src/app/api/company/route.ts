import { getDb, out } from "@/server/db";
import { handle, requireSession } from "@/server/auth";
import { cleanCompany } from "@/server/clean";

export const GET = handle(async () => {
  const s = await requireSession();
  const doc = await (await getDb()).collection("companies").findOne({ _id: s.companyId as never });
  return Response.json(out(doc));
});

export const PUT = handle(async (req: Request) => {
  const s = await requireSession();
  const fields = cleanCompany(await req.json());
  const doc = await (await getDb())
    .collection("companies")
    .findOneAndUpdate({ _id: s.companyId as never }, { $set: fields }, { returnDocument: "after" });
  return Response.json(out(doc));
});
