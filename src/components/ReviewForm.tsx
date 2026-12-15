"use client";

import clsx from "clsx";
import { useActionState, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { sendReviewAction, type ReviewState } from "@/app/feedback/actions";
import { tr, type Lang } from "@/lib/i18n";
import { FACES } from "@/lib/review-faces";

type Saved = { rating: number; recommend: string | null; comment: string | null; improve: string | null } | null;

export function ReviewForm({ lang = "EN", saved }: { lang?: Lang; saved: Saved }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const [editing, setEditing] = useState(!saved);
  const [rating, setRating] = useState<number | null>(saved?.rating ?? null);
  const [state, action, pending] = useActionState<ReviewState, FormData>(async (prev, form) => {
    const res = await sendReviewAction(prev, form);
    if (res?.ok) setEditing(false);
    return res;
  }, undefined);

  if (!editing) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
        <CheckCircle2 className="h-12 w-12 text-emerald-500" aria-hidden />
        <p className="text-lg font-bold">{t("Thank you! We got your review.", "धन्यवाद! आपका रिव्यू हमें मिल गया।")}</p>
        {saved && <p className="font-semibold"><span aria-hidden>{FACES[saved.rating - 1].emoji}</span> {t("Your review:", "आपका रिव्यू:")} {t(FACES[saved.rating - 1].en, FACES[saved.rating - 1].hi)}</p>}
        <p className="text-sm text-slate-600">{t("Your words help us make ExamMentor better for every student.", "आपकी बात से हम ExamMentor को हर छात्र के लिए बेहतर बनाएँगे।")}</p>
        <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>{t("Change my review", "मेरा रिव्यू बदलें")}</button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-6">
      <fieldset>
        <legend className="mb-3 font-semibold">{t("1. How happy are you with ExamMentor?", "1. आप ExamMentor से कितने खुश हैं?")}</legend>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
          {FACES.map((f) => (
            <label
              key={f.value}
              className={clsx(
                "flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 px-1 py-3 text-center transition active:scale-95",
                rating === f.value ? "border-brand-500 bg-brand-50 shadow-sm" : "border-slate-200 bg-white hover:border-brand-300",
              )}
            >
              <input type="radio" name="rating" value={f.value} className="sr-only" checked={rating === f.value} onChange={() => setRating(f.value)} required />
              <span className="text-3xl sm:text-4xl" aria-hidden>{f.emoji}</span>
              <span className="text-[11px] font-semibold leading-tight sm:text-sm">{t(f.en, f.hi)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-semibold">{t("2. Would you tell a friend to use ExamMentor?", "2. क्या आप किसी दोस्त को ExamMentor इस्तेमाल करने को कहेंगे?")}</legend>
        <div className="flex flex-wrap gap-2">
          {([["YES", "Yes", "हाँ"], ["MAYBE", "Maybe", "शायद"], ["NO", "No", "नहीं"]] as const).map(([v, en, hi]) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="recommend" value={v} defaultChecked={saved?.recommend === v} className="peer sr-only" />
              <span className="inline-block rounded-full border-2 border-slate-200 bg-white px-5 py-2 font-semibold transition peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400">{t(en, hi)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <p className="-mb-3 text-sm text-slate-600">{t("Questions 3 and 4 are optional. You can write in Hindi or English.", "प्रश्न 3 और 4 ज़रूरी नहीं हैं। हिन्दी या अंग्रेज़ी में लिख सकते हैं।")}</p>
      <div>
        <label htmlFor="review-comment" className="mb-2 block font-semibold">{t("3. What did you like? 👍", "3. आपको क्या अच्छा लगा? 👍")}</label>
        <textarea id="review-comment" name="comment" rows={3} maxLength={1000} defaultValue={saved?.comment ?? ""} className="input" />
      </div>
      <div>
        <label htmlFor="review-improve" className="mb-2 block font-semibold">{t("4. What did you not like? What should we make better? 👎", "4. आपको क्या अच्छा नहीं लगा? हमें क्या बेहतर करना चाहिए? 👎")}</label>
        <textarea id="review-improve" name="improve" rows={3} maxLength={1000} defaultValue={saved?.improve ?? ""} className="input" />
      </div>

      {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="btn-primary w-full px-6 py-3 sm:w-auto" disabled={pending || !rating}>
        {pending ? t("Sending…", "भेजा जा रहा है…") : t("Send my review", "मेरा रिव्यू भेजें")}
      </button>
    </form>
  );
}
