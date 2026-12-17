import { randomUUID } from "node:crypto";
import { getDb } from "@/server/db";
import { handle, hashPassword, HttpError, startSession } from "@/server/auth";

export const POST = handle(async (req: Request) => {
  const { email, password, company } = await req.json();
  const mail = String(email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) throw new HttpError(400, "Enter a valid email.");
  if (typeof password !== "string" || password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.");
  const name = String(company ?? "").trim().slice(0, 200);
  if (!name) throw new HttpError(400, "Enter your company name.");

  const db = await getDb();
  if (await db.collection("users").findOne({ email: mail })) throw new HttpError(409, "An account with this email already exists.");

  const companyId = randomUUID();
  const userId = randomUUID();
  const now = new Date().toISOString();
  await db.collection("companies").insertOne({
    _id: companyId as never, name, address: "", city: "", province: "ON", phone: "", emergency_phone: "", email: mail, plan: "trial", created_at: now,
  });
  await db.collection("users").insertOne({
    _id: userId as never, email: mail, password_hash: await hashPassword(password), company_id: companyId, role: "admin", created_at: now,
  });
  await startSession({ userId, companyId });
  return Response.json({ ok: true });
});
