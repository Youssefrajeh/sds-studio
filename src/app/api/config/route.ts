import { dbConfigured } from "@/server/db";
import { getSession } from "@/server/auth";

// One quick call on page load: is there a database, and is the user signed in?
// Checking the session only reads the signed cookie, so this never waits on MongoDB.
export const dynamic = "force-dynamic";

export async function GET() {
  if (!dbConfigured()) return Response.json({ db: false, signedIn: false });
  const signedIn = !!(await getSession().catch(() => null));
  return Response.json({ db: true, signedIn });
}
