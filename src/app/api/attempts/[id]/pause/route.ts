import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { handle } from "@/lib/server/http";
import { pauseAttempt, resumeAttempt } from "@/lib/server/pause";

/** POST {} pauses the test; POST { resume: true } starts the clock again. */
export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  return NextResponse.json(body?.resume === true ? await resumeAttempt(user.id, id) : await pauseAttempt(user.id, id));
});
