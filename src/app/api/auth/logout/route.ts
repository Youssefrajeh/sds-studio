import { endSession, handle } from "@/server/auth";

export const POST = handle(async () => {
  await endSession();
  return Response.json({ ok: true });
});
