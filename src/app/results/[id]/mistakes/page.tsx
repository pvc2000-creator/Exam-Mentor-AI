import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { Bar, ExplainBox, ResultSubpage } from "@/components/ResultParts";
import { loadResult } from "@/lib/server/result-data";
import { MISTAKE_WORDS, PATTERN_WORDS, inLang, patternStrength } from "@/lib/result-words";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Why did I lose marks? · ExamMentor AI" };

export default async function Mistakes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [d, lang] = await Promise.all([loadResult(id), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const blanks = d.attempt.unansweredCount ?? 0;
  // The app's own reading, for patterns the student's tags do not already cover (mainly blank answers).
  const appPatterns = (d.summary.errorPatterns ?? []).filter((p) => p.category !== "UNCLASSIFIED");
  const qWord = (n: number) => t(`${n} ${n === 1 ? "question" : "questions"}`, `${n} प्रश्न`);

  return (
    <ResultSubpage attemptId={id} slug="mistakes" lang={lang}>
      {d.taggedTotal === 0 && blanks === 0 ? (
        <Card><p className="text-lg font-semibold">{t("You made no mistakes in this test. Excellent!", "इस टेस्ट में आपने कोई गलती नहीं की। बहुत बढ़िया!")}</p></Card>
      ) : null}

      {d.mistakeOrder.length > 1 && (
        <Card
          title={t("Your mistakes", "आपकी गलतियाँ")}
          subtitle={t("This comes from the reasons you tagged (or the app guessed) for each wrong answer. Biggest problem first.", "यह हर गलत उत्तर के लिए आपके चुने (या ऐप के अनुमान वाले) कारणों से बना है। सबसे बड़ी समस्या पहले।")}
        >
          <ul className="space-y-1.5">
            {d.mistakeOrder.map((k) => (
              <li key={k} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
                <span className="font-medium">{inLang(MISTAKE_WORDS[k], lang).name}</span>
                <span className="text-slate-600">{qWord(d.mistakes[k])}</span>
                <span className="col-span-2"><Bar value={(d.mistakes[k] / d.taggedTotal) * 100} tone="red" /></span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {d.mistakeOrder.map((k, i) => {
        const w = inLang(MISTAKE_WORDS[k], lang);
        return (
          <Card
            key={k}
            title={<>{i === 0 && <Badge tone="red">{t("Fix this first", "पहले इसे ठीक करें")}</Badge>} {w.name}</>}
            subtitle={t(`${d.mistakes[k]} of your ${d.taggedTotal} wrong answers`, `आपके ${d.taggedTotal} गलत उत्तरों में से ${d.mistakes[k]}`)}
          >
            <ExplainBox {...w} tone={i === 0 ? "amber" : "slate"} lang={lang} />
          </Card>
        );
      })}

      {blanks > 0 && (
        <Card title={t(`Left blank: ${qWord(blanks)}`, `खाली छोड़े: ${qWord(blanks)}`)}>
          <ExplainBox
            lang={lang}
            means={t("You did not choose any answer for these questions, so they got 0 marks.", "इन प्रश्नों में आपने कोई उत्तर नहीं चुना, इसलिए इनके 0 अंक मिले।")}
            why={t("Usually time ran out, or the question looked too hard and you moved on.", "अक्सर समय खत्म हो जाता है, या प्रश्न बहुत कठिन लगा और आप आगे बढ़ गए।")}
            fix={
              d.negativeMarking
                ? [t("Answer the questions you are fairly sure about.", "जिन प्रश्नों के बारे में आप काफ़ी पक्के हैं, उनके उत्तर दें।"), t("Don't get stuck on one question. Move on and come back at the end.", "एक प्रश्न पर अटकें नहीं। आगे बढ़ें और आखिर में लौटें।")]
                : [
                    t("No marks are cut for a wrong answer in this exam, so never leave a question blank.", "इस परीक्षा में गलत उत्तर पर अंक नहीं कटते, इसलिए कोई प्रश्न खाली न छोड़ें।"),
                    t("If you don't know, remove the answers you know are wrong and guess from the rest.", "अगर नहीं पता, तो पक्के गलत विकल्प हटाएँ और बचे हुए में से अंदाज़ा लगाएँ।"),
                    t("Keep the last 5 minutes to fill in any blanks.", "आखिरी 5 मिनट खाली प्रश्न भरने के लिए रखें।"),
                  ]
            }
          />
        </Card>
      )}

      {appPatterns.length > 0 && (
        <Card
          title={t("What the app noticed", "ऐप ने क्या देखा")}
          subtitle={t(
            "The app also looks at your time and your chosen answer to guess the reason. This is a second opinion; your own choice above matters more.",
            "ऐप आपके समय और चुने गए उत्तर को देखकर भी कारण का अंदाज़ा लगाता है। यह दूसरी राय है; ऊपर आपका अपना चुनाव ज़्यादा मायने रखता है।",
          )}
        >
          <ul className="space-y-3">
            {appPatterns.map((p) => {
              const w = inLang(PATTERN_WORDS[p.category], lang);
              const s = patternStrength(p.status, lang);
              return (
                <li key={p.category} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{w.name}</span>
                    <span className="flex items-center gap-2"><span className="text-slate-500">{t(`${p.count} ${p.count === 1 ? "time" : "times"}`, `${p.count} बार`)}</span><Badge tone={s.tone}>{s.text}</Badge></span>
                  </div>
                  <p className="mt-1 text-slate-700">{w.means} <span className="text-slate-500">{t("Why the app thinks so:", "ऐप ऐसा क्यों सोचता है:")} {w.why}</span></p>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            {t("\"Seen a little, not sure yet\" means it happened only once or twice, so it may not be a real habit yet.", "\"थोड़ा दिखा, अभी पक्का नहीं\" का मतलब है यह केवल एक-दो बार हुआ, इसलिए यह अभी आदत नहीं भी हो सकती।")}
          </p>
        </Card>
      )}

      <div className="flex flex-wrap gap-3">
        <Link href="/errors" className="btn-secondary">{t("See mistakes from all my tests", "मेरे सभी टेस्ट की गलतियाँ देखें")}</Link>
        <Link href="/review" className="btn-secondary">{t("Practise my old mistakes", "पुरानी गलतियों का अभ्यास करें")}</Link>
      </div>
    </ResultSubpage>
  );
}
