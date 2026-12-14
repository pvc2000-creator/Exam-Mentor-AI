import Link from "next/link";
import { Card } from "@/components/ui";
import { ResultSubpage } from "@/components/ResultParts";
import { StartMockButton } from "@/components/StartMockButton";
import { latestRecs, loadResult } from "@/lib/server/result-data";
import { SLOT_WORDS, howSteps, recText } from "@/lib/result-words";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "What should I do next? · ExamMentor AI" };

export default async function Next({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await loadResult(id);
  const [recs, lang] = await Promise.all([latestRecs(d.user.id, id), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const topicLink = (r: (typeof recs)[number]) => (r.nodeId && d.cat.topicName.has(r.nodeId) ? `/syllabus/${r.nodeId}` : null);
  const slotCounts = new Map<string, number>();
  for (const q of d.attempt.mockTest.questions) slotCounts.set(q.slotCategory, (slotCounts.get(q.slotCategory) ?? 0) + 1);
  const shortages = (d.attempt.mockTest.shortages ?? []) as Array<{ topicId: string; note: string }>;
  const qWord = (v: number) => t(`${v} ${v === 1 ? "question" : "questions"}`, `${v} प्रश्न`);

  const perfect = (d.attempt.incorrectCount ?? 0) === 0 && (d.attempt.unansweredCount ?? 0) === 0;
  if (perfect) {
    // No mistakes here: advice from other tests would only confuse, so point to the overall picture instead.
    return (
      <ResultSubpage attemptId={id} slug="next" lang={lang}>
        <Card className="border-emerald-200 bg-emerald-50 text-center">
          <p className="text-lg font-semibold">{t("Nothing to fix from this test. Excellent!", "इस टेस्ट से कुछ ठीक नहीं करना है। बहुत बढ़िया!")}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/progress" className="btn-primary">{t("See my overall progress", "मेरी कुल प्रगति देखें")}</Link>
            <Link href="/mocks" className="btn-secondary">{t("Take another mock", "एक और मॉक दें")}</Link>
          </div>
        </Card>
      </ResultSubpage>
    );
  }

  return (
    <ResultSubpage attemptId={id} slug="next" lang={lang}>
      <Card className="border-brand-200 bg-brand-50">
        <p className="text-lg font-semibold">{t("Best next step: take your next practice test", "सबसे अच्छा अगला कदम: अपना अगला प्रैक्टिस टेस्ट दें")}</p>
        <p className="mb-3 text-slate-700">
          {t(
            "It is made from this test: more questions from your weak topics, your old mistakes asked again, and a few from strong topics so you don't forget them.",
            "यह इसी टेस्ट से बनता है: कमज़ोर टॉपिक से ज़्यादा प्रश्न, पुरानी गलतियाँ दोबारा, और मज़बूत टॉपिक से कुछ प्रश्न ताकि आप उन्हें भूलें नहीं।",
          )}
        </p>
        <div className="flex flex-wrap gap-3">
          <StartMockButton type="ADAPTIVE_WEAKNESS" label={t("Start personalised mock", "मेरा मॉक शुरू करें")} className="btn-accent px-5 py-3 text-base" lang={lang} />
          <Link href="/plan" className="btn-secondary px-5 py-3 text-base">{t("Prepare first", "पहले तैयारी करें")}</Link>
        </div>
      </Card>

      {recs.length > 0 && (
        <Card title={t("Your to-do list", "आपकी करने की सूची")} subtitle={t("Most important first", "सबसे ज़रूरी पहले")}>
          <ol className="space-y-3">
            {recs.map((r, i) => {
              const how = howSteps(r.kind, r.nodeId, lang);
              const text = recText(r, lang);
              return (
                <li key={r.id} className="flex gap-3 rounded-lg border border-slate-200 p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
                  <span className="flex-1 space-y-2">
                    <span className="block font-semibold">{text.title}</span>
                    <span className="block text-sm text-slate-700"><strong>{t("Why:", "क्यों:")}</strong> {text.reason}</span>
                    {how.length > 0 && (
                      <span className="block rounded-lg bg-slate-50 p-2.5 text-sm text-slate-700">
                        <strong>{t("How to do it:", "कैसे करें:")}</strong>
                        <ol className="mt-1 list-decimal space-y-0.5 pl-5">{how.map((h) => <li key={h}>{h}</li>)}</ol>
                      </span>
                    )}
                    {topicLink(r) && <Link href={topicLink(r)!} className="btn-secondary px-3 py-1.5">{t("Open this topic", "यह टॉपिक खोलें")}</Link>}
                  </span>
                </li>
              );
            })}
          </ol>
          <Link href="/plan" className="mt-3 inline-block font-semibold text-brand-700 underline">{t("See my full study plan →", "मेरा पूरा स्टडी प्लान देखें →")}</Link>
        </Card>
      )}

      <Card
        title={t("How was this test made?", "यह टेस्ट कैसे बना?")}
        subtitle={t("The app does not pick questions at random. This is why each group of questions was in your test.", "ऐप प्रश्न ऐसे ही नहीं चुनता। आपके टेस्ट में हर समूह के प्रश्न इस कारण से थे।")}
      >
        <ul className="space-y-1.5 text-sm">
          {[...slotCounts.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => (
            <li key={k} className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
              <span>{SLOT_WORDS[k] ? t(SLOT_WORDS[k].en, SLOT_WORDS[k].hi) : k}</span>
              <span className="font-semibold">{qWord(v)}</span>
            </li>
          ))}
        </ul>
        {shortages.length > 0 && (
          <p className="mt-3 text-xs text-amber-800">
            {t("Our question bank had too few questions for:", "इन टॉपिक के लिए हमारे प्रश्न बैंक में कम प्रश्न थे:")} {shortages.map((s) => d.cat.topicLabel(s.topicId, lang)).join(", ")}.{" "}
            {t("Other questions were used instead.", "उनकी जगह दूसरे प्रश्न लिए गए।")}
          </p>
        )}
      </Card>
    </ResultSubpage>
  );
}
