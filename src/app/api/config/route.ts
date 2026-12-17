import { dbConfigured } from "@/server/db";

export async function GET() {
  return Response.json({ db: dbConfigured });
}
