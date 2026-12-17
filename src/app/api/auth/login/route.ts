import { getDb } from "@/server/db";
import { handle, HttpError, startSession, verifyPassword } from "@/server/auth";

export const POST = handle(async (req: Request) => {
  const { email, password } = await req.json();
  const db = await getDb();
  const user = await db.collection("users").findOne({ email: String(email ?? "").trim().toLowerCase() });
  if (!user || !(await verifyPassword(String(password ?? ""), user.password_hash))) {
    throw new HttpError(401, "Wrong email or password.");
  }
  await startSession({ userId: String(user._id), companyId: user.company_id });
  return Response.json({ ok: true });
});
