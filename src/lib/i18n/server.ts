import { cookies } from "next/headers";
import { cache } from "react";
import { getCurrentUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { isLang, LANG_COOKIE, makeT, type Lang } from "./core";

/** The language picked with the English / हिन्दी button; else the signed-in student's saved choice; else English. */
export const getLang = cache(async (): Promise<Lang> => {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(c)) return c;
  const user = await getCurrentUser();
  return user?.preferredLanguage === "HI" ? "HI" : "EN";
});

export const getT = cache(async () => makeT(await getLang()));

/** English subject/topic name to its Hindi name, for test titles saved in English. Empty when English is on. */
export const getHindiNames = cache(async (): Promise<ReadonlyMap<string, string>> => {
  if ((await getLang()) !== "HI") return new Map();
  const [subjects, topics] = await Promise.all([
    prisma.subject.findMany({ select: { name: true, nameHi: true } }),
    prisma.topic.findMany({ select: { name: true, nameHi: true } }),
  ]);
  return new Map([...subjects, ...topics].filter((x) => x.nameHi).map((x) => [x.name, x.nameHi!]));
});
