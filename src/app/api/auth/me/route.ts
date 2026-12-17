import { getDb } from "@/server/db";
import { handle, requireSession } from "@/server/auth";

export const GET = handle(async () => {
  const s = await requireSession();
  const user = await (await getDb()).collection("users").findOne({ _id: s.userId as never }, { projection: { email: 1 } });
  return Response.json({ email: user?.email ?? null });
});
