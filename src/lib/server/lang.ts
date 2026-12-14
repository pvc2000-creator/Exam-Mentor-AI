import { cookies } from "next/headers";
import { cache } from "react";
import { getCurrentUser } from "./auth";
import { LANG_COOKIE, isLang, type Lang } from "../i18n";

/** The language for this request: the cookie set by the language button, else the account's choice, else English. */
export const getLang = cache(async (): Promise<Lang> => {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(c)) return c;
  const user = await getCurrentUser().catch(() => null);
  return user?.preferredLanguage === "HI" ? "HI" : "EN";
});
