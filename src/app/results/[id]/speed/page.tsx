import clsx from "clsx";
import { Badge, Card } from "@/components/ui";
import { ExplainBox, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { speedIn, type SpeedKey } from "@/lib/result-words";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Am I fast enough? · ExamMentor AI" };

const BOX: Record<SpeedKey, string> = { fastRight: "bg-emerald-50 text-emerald-900", slowRight: "bg-amber-50 text-amber-900", fastWrong: "bg-red-50 text-red-900", slowWrong: "bg-slate-100 text-slate-800" };
const ORDER: SpeedKey[] = ["fastRight", "slowRight", "fastWrong", "slowWrong"];

export default async function Speed({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [d, lang] = await Promise.all([loadResult(id), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const usedMin = Math.floor((d.attempt.timeSpentSec ?? 0) / 60);
  const totalMin = Math.round(d.attempt.mockTest.durationSec / 60);
  const answered = ORDER.reduce((a, k) => a + d.speed[k], 0);
  // The biggest problem box (ignoring the good one).
  const worst = (["slowRight", "fastWrong", "slowWrong"] as SpeedKey[]).sort((a, b) => d.speed[b] - d.speed[a])[0];
  const perQ = answered ? Math.round((d.attempt.timeSpentSec ?? 0) / answered) : 0;
  const w = speedIn(worst, lang);

  return (
    <ResultSubpage attemptId={id} slug="speed" lang={lang}>
      <Card>
        <p className="text-lg font-semibold text-slate-900">
          {t(`You used ${usedMin < 1 ? "less than 1" : usedMin} of ${totalMin} minutes.`, `आपने ${totalMin} में से ${usedMin < 1 ? "1 से कम" : usedMin} मिनट लगाए।`)}
        </p>
        {perQ > 0 && <p className="text-slate-700">{t(`That is about ${perQ} seconds for each question you answered.`, `यानी हर हल किए प्रश्न पर लगभग ${perQ} सेकंड।`)}</p>}
        <p className="mt-3 text-sm text-slate-600">
          <strong>{t("How we check speed:", "गति कैसे जाँचते हैं:")}</strong>{" "}
          {t(
            "every question has a fair time to solve it (for example, 40 seconds for an easy one). \"Fast\" means you took less than that time. \"Slow\" means you took more.",
            "हर प्रश्न का एक सही समय होता है (जैसे आसान प्रश्न के लिए 40 सेकंड)। \"तेज़\" यानी उससे कम समय लगा। \"धीरे\" यानी उससे ज़्यादा।",
          )}
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {ORDER.map((k) => {
          const x = speedIn(k, lang);
          return (
            <div key={k} className={clsx("rounded-xl p-4", BOX[k])}>
              <p className="text-3xl font-bold">{d.speed[k]}</p>
              <p className="font-semibold">{x.name}</p>
              <p className="text-sm opacity-80">{x.means}</p>
            </div>
          );
        })}
      </div>

      {answered > 0 && d.speed[worst] > 0 && (
        <Card title={<><Badge tone="red">{t("Work on this first", "पहले इस पर काम करें")}</Badge> {w.name}: {t(`${d.speed[worst]} questions`, `${d.speed[worst]} प्रश्न`)}</>}>
          <ExplainBox {...w} tone="amber" lang={lang} />
        </Card>
      )}

      <details className="card">
        <summary className="cursor-pointer text-lg font-semibold text-brand-700">{t("What does each box mean? (tap to open)", "हर बॉक्स का मतलब क्या है? (खोलने के लिए टैप करें)")}</summary>
        <div className="mt-4 space-y-4">
          {ORDER.filter((k) => k !== worst || d.speed[worst] === 0).map((k) => (
            <div key={k}>
              <p className="mb-1 font-semibold">{speedIn(k, lang).name} ({d.speed[k]})</p>
              <ExplainBox {...speedIn(k, lang)} lang={lang} />
            </div>
          ))}
        </div>
      </details>
    </ResultSubpage>
  );
}
