import clsx from "clsx";
import { Badge, Card } from "@/components/ui";
import { ExplainBox, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { SPEED_WORDS, type SpeedKey } from "@/lib/result-words";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Am I fast enough? · ExamMentor AI" };

const BOX: Record<SpeedKey, string> = { fastRight: "bg-emerald-50 text-emerald-900", slowRight: "bg-amber-50 text-amber-900", fastWrong: "bg-red-50 text-red-900", slowWrong: "bg-slate-100 text-slate-800" };
const ORDER: SpeedKey[] = ["fastRight", "slowRight", "fastWrong", "slowWrong"];

export default async function Speed({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [d, t] = await Promise.all([loadResult(id), getT()]);
  const usedMin = Math.floor((d.attempt.timeSpentSec ?? 0) / 60);
  const totalMin = Math.round(d.attempt.mockTest.durationSec / 60);
  const answered = ORDER.reduce((a, k) => a + d.speed[k], 0);
  // The biggest problem box (ignoring the good one).
  const worst = (["slowRight", "fastWrong", "slowWrong"] as SpeedKey[]).sort((a, b) => d.speed[b] - d.speed[a])[0];
  const perQ = answered ? Math.round((d.attempt.timeSpentSec ?? 0) / answered) : 0;

  return (
    <ResultSubpage attemptId={id} slug="speed">
      <Card>
        <p className="text-lg font-semibold text-slate-900">{usedMin < 1 ? t("You used less than 1 of {total} minutes.", { total: totalMin }) : t("You used {n} of {total} minutes.", { n: usedMin, total: totalMin })}</p>
        {perQ > 0 && <p className="text-slate-700">{t("That is about {n} seconds for each question you answered.", { n: perQ })}</p>}
        <p className="mt-3 text-sm text-slate-600">
          <strong>{t("How we check speed:")}</strong> {t("every question has a fair time to solve it (for example, 40 seconds for an easy one). \"Fast\" means you took less than that time. \"Slow\" means you took more.")}
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {ORDER.map((k) => (
          <div key={k} className={clsx("rounded-xl p-4", BOX[k])}>
            <p className="text-3xl font-bold">{d.speed[k]}</p>
            <p className="font-semibold">{t(SPEED_WORDS[k].name)}</p>
            <p className="text-sm opacity-80">{t(SPEED_WORDS[k].means)}</p>
          </div>
        ))}
      </div>

      {answered > 0 && d.speed[worst] > 0 && (
        <Card title={<><Badge tone="red">{t("Work on this first")}</Badge> {t(SPEED_WORDS[worst].name)}: {t.n(d.speed[worst], "{n} question", "{n} questions")}</>}>
          <ExplainBox {...SPEED_WORDS[worst]} tone="amber" />
        </Card>
      )}

      <details className="card">
        <summary className="cursor-pointer text-lg font-semibold text-brand-700">{t("What does each box mean? (tap to open)")}</summary>
        <div className="mt-4 space-y-4">
          {ORDER.filter((k) => k !== worst || d.speed[worst] === 0).map((k) => (
            <div key={k}>
              <p className="mb-1 font-semibold">{t(SPEED_WORDS[k].name)} ({d.speed[k]})</p>
              <ExplainBox {...SPEED_WORDS[k]} />
            </div>
          ))}
        </div>
      </details>
    </ResultSubpage>
  );
}
