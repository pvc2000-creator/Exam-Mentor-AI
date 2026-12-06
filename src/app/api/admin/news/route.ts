import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { handle } from "@/lib/server/http";
import { createNews } from "@/lib/server/news";

export const POST = handle(async (req: Request) => {
  const admin = await requireUser("ADMIN");
  const item = await createNews(admin.id, await req.json());
  return NextResponse.json({ id: item.id });
});
