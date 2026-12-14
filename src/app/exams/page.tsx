import clsx from "clsx";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { requirePageUser } from "@/lib/server/auth";
import { EXAMS, examName } from "@/lib/exams";
import { chooseExamAction } from "./actions";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Choose your exam · ExamMentor AI" };

export default async function ChooseExam({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requirePageUser();
  const { welcome } = await searchParams;
  const first = user.name.split(" ")[0];
  const lang = await getLang();
  const t = (en: string, hi: string) => tr(lang, en, hi);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="hero animate-rise">
        <p className="relative text-xs font-bold uppercase tracking-widest text-accent-300">{welcome ? t(`Welcome, ${first}`, `स्वागत है, ${first}`) : t("My exam", "मेरी परीक्षा")}</p>
        <h1 className="relative mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{t("Which exam are you preparing for?", "आप किस परीक्षा की तैयारी कर रहे हैं?")}</h1>
        <p className="relative mt-2 max-w-lg text-white/75">
          {t("Pick your exam. Your mocks, results and study plan will all be made for it. You can change it any time.", "अपनी परीक्षा चुनें। आपके मॉक, रिज़ल्ट और स्टडी प्लान उसी के लिए बनेंगे। आप इसे कभी भी बदल सकते हैं।")}
        </p>
      </section>

      <ul className="grid gap-3 sm:grid-cols-2">
        {EXAMS.map((e, i) => {
          const mine = user.targetExam === e.code;
          return (
            <li key={e.code} className="animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
              {e.open ? (
                <form action={chooseExamAction}>
                  <input type="hidden" name="exam" value={e.code} />
                  {welcome && <input type="hidden" name="welcome" value="1" />}
                  <button
                    type="submit"
                    className={clsx(
                      "group flex w-full items-center gap-3 rounded-3xl border-2 bg-white p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.99]",
                      mine ? "border-brand-500" : "border-accent-300",
                    )}
                  >
                    <span aria-hidden className={clsx("grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-2xl shadow-md", e.tint)}>{e.emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-extrabold text-slate-900">{examName(e, lang)}</span>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-100">
                        <CheckCircle2 aria-hidden className="h-3.5 w-3.5" /> {mine ? t("Your exam", "आपकी परीक्षा") : t("Mocks available now", "मॉक अभी उपलब्ध")}
                      </span>
                    </span>
                    <span className="btn-accent shrink-0 px-3 py-2">
                      {mine ? t("Open", "खोलें") : t("Choose", "चुनें")} <ArrowRight aria-hidden className="h-4 w-4" />
                    </span>
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-3 rounded-3xl border border-slate-200/70 bg-white/70 p-4" aria-disabled="true">
                  <span aria-hidden className={clsx("grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-2xl opacity-60 grayscale-[40%]", e.tint)}>{e.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-extrabold text-slate-500">{examName(e, lang)}</span>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500">
                      <Clock aria-hidden className="h-3.5 w-3.5" /> {t("Coming soon", "जल्द आ रहा है")}
                    </span>
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="muted text-center">{t("More exams are being added. Mocks for an exam open here as soon as its question bank is checked.", "और परीक्षाएँ जोड़ी जा रही हैं। किसी परीक्षा का प्रश्न बैंक जाँचते ही उसके मॉक यहाँ खुल जाएँगे।")}</p>
    </div>
  );
}
