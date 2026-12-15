"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";
import { reviewSchema, saveAppReview } from "@/lib/server/app-reviews";

export type ReviewState = { ok?: boolean; error?: string } | undefined;

export async function sendReviewAction(_: ReviewState, form: FormData): Promise<ReviewState> {
  const user = await requireUser();
  const lang = await getLang();
  const t = (en: string, hi: string) => tr(lang, en, hi);
  if (!rateLimit(`app-review:${user.id}`, 10, 60 * 60_000).ok) return { error: t("Too many tries. Please try again later.", "बहुत बार कोशिश हुई। थोड़ी देर बाद फिर कोशिश करें।") };
  const parsed = reviewSchema.safeParse({
    rating: form.get("rating") ?? undefined,
    recommend: form.get("recommend") || undefined,
    comment: form.get("comment") ?? undefined,
    improve: form.get("improve") ?? undefined,
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "rating") return { error: t("Please tap a face to say how happy you are.", "कृपया एक चेहरा चुनें कि आप कितने खुश हैं।") };
    if (field === "comment" || field === "improve") return { error: t("Your message is too long. Please keep it under 1000 letters.", "आपका संदेश बहुत लंबा है। 1000 अक्षरों से कम रखें।") };
    return { error: t("Something went wrong. Please try again.", "कुछ गलत हुआ। फिर से कोशिश करें।") };
  }
  await saveAppReview(user.id, parsed.data);
  revalidatePath("/feedback");
  revalidatePath("/admin/reviews");
  return { ok: true };
}
