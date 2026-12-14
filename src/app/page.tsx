import Link from "next/link";
import { ArrowRight, BarChart3, Bell, Brain, CheckCircle2, Flame, GraduationCap, ListChecks, Sparkles, Target } from "lucide-react";
import { EXAMS, examName } from "@/lib/exams";
import { latestNews } from "@/lib/server/news";
import { NewsList } from "@/components/NewsList";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/server/lang";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: Target, title: "Discover where you stand", text: "Take a 50-question starting test to find your strengths and weaknesses.", titleHi: "जानिए आप कहाँ खड़े हैं", textHi: "50 सवालों का पहला टेस्ट दीजिए और जानिए आप किसमें मज़बूत हैं और किसमें कमज़ोर।", tint: "from-accent-400 to-accent-600" },
  { icon: Brain, title: "Understand your mistakes", text: "Didn't know the answer? Rushed? Misread the question? One tap helps ExamMentor understand why.", titleHi: "अपनी गलतियाँ समझिए", textHi: "जवाब नहीं आता था? जल्दी की? सवाल गलत पढ़ा? एक टैप से ExamMentor समझ जाता है कि गलती क्यों हुई।", tint: "from-red-400 to-rose-600" },
  { icon: Sparkles, title: "Practise with purpose", text: "Your next mock is personalised to focus on the areas where you need the most improvement.", titleHi: "सही दिशा में अभ्यास कीजिए", textHi: "आपका अगला मॉक आपके लिए बनता है, उन टॉपिक पर जहाँ आपको सबसे ज़्यादा सुधार चाहिए।", tint: "from-brand-400 to-brand-700" },
];

const FEATURES = [
  { icon: Target, title: "Turn weaknesses into strengths", text: "A topic you find hard keeps coming back with new questions until you get it right again and again.", titleHi: "कमज़ोरी को ताकत बनाइए", textHi: "जो टॉपिक कठिन लगता है, वह नए सवालों के साथ बार-बार आता है, जब तक आप उसे लगातार सही न करने लगें।" },
  { icon: BarChart3, title: "See how far you've come", text: "Marks, accuracy and speed after every test, in simple words, with what to do next.", titleHi: "देखिए आप कितना आगे बढ़े", textHi: "हर टेस्ट के बाद अंक, सही जवाबों का प्रतिशत और स्पीड, आसान शब्दों में, साथ में आगे क्या करना है।" },
  { icon: ListChecks, title: "Know exactly what to study next", text: "Every suggestion tells you why, and what to do to move on.", titleHi: "जानिए आगे क्या पढ़ना है", textHi: "हर सुझाव बताता है कि क्यों, और आगे बढ़ने के लिए क्या करना है।" },
  { icon: Bell, title: "Never miss important exam updates", text: "Vacancy, admit card, answer key and result notices in one place, with the official link.", titleHi: "परीक्षा की ज़रूरी खबर न छूटे", textHi: "भर्ती, एडमिट कार्ड, आंसर की और रिज़ल्ट की सूचना एक जगह, आधिकारिक लिंक के साथ।" },
  { icon: Flame, title: "Build a winning habit", text: "See the days you practised this week and keep the chain going.", titleHi: "रोज़ पढ़ने की आदत बनाइए", textHi: "देखिए इस हफ़्ते आपने किन दिनों अभ्यास किया, और सिलसिला जारी रखिए।" },
];

export default async function Landing() {
  const [news, lang] = await Promise.all([latestNews(5).catch(() => []), getLang()]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  return (
    <div>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-night-900 text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-24 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand-600/50 blur-3xl" />
          <div className="absolute -bottom-40 -left-24 h-[24rem] w-[24rem] rounded-full bg-accent-500/25 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
        </div>
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 md:grid-cols-[1.1fr_0.9fr] md:pb-24 md:pt-16">
          <div className="animate-rise">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/85 ring-1 ring-white/15">
              <span className="h-2 w-2 rounded-full bg-accent-400" /> {t("For competitive exams in India", "भारत की प्रतियोगी परीक्षाओं के लिए")}
            </p>
            <h1 className="mt-5 text-[40px] font-extrabold leading-[1.05] tracking-tight md:text-6xl">
              {lang === "HI" ? <>हर गलती कुछ <span className="bg-gradient-to-r from-accent-300 to-accent-500 bg-clip-text text-transparent">सिखाती है।</span></> : <>Every mistake tells a <span className="bg-gradient-to-r from-accent-300 to-accent-500 bg-clip-text text-transparent">story.</span></>}
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/75">
              {t("ExamMentor helps you understand yours: where you lose marks, why you lose them, and what to practise next. Then it makes your next mock just for you.", "ExamMentor आपकी गलतियाँ समझने में मदद करता है: आपके अंक कहाँ कटते हैं, क्यों कटते हैं, और आगे क्या अभ्यास करना है। फिर आपका अगला मॉक सिर्फ़ आपके लिए बनाता है।")}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/register" className="btn-accent px-6 py-3.5 text-base">{t("Get started", "शुरू करें")} <ArrowRight aria-hidden className="h-5 w-5" /></Link>
              <Link href="/login" className="btn-ghost-light px-6 py-3.5 text-base">{t("I have an account", "मेरा अकाउंट है")}</Link>
            </div>
            <dl className="mt-8 grid max-w-md grid-cols-3 gap-3 text-center">
              {[["50", t("question strength test", "सवालों का पहला टेस्ट")], [t("1 tap", "1 टैप"), t("to log a mistake", "में गलती दर्ज")], [`${EXAMS.length}`, t("exams planned", "परीक्षाएँ आने वाली")]].map(([v, l]) => (
                <div key={l} className="glass p-3">
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-2xl font-extrabold">{v}</dd>
                  <dd className="text-[11px] font-semibold text-white/60">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* A small picture of the app, drawn with HTML so it stays sharp on every phone. */}
          <div aria-hidden className="relative mx-auto w-full max-w-[300px] animate-float">
            <div className="rounded-[40px] border border-white/15 bg-white/5 p-2.5 shadow-2xl backdrop-blur">
              <div className="overflow-hidden rounded-[32px] bg-[#f4f6fc] text-night-900">
                <div className="bg-night-900 p-4 pb-5 text-white">
                  <p className="text-[10px] font-semibold text-white/60">Good evening</p>
                  <p className="text-xl font-extrabold">Welcome, <span className="text-accent-400">Priya</span></p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="grid h-16 w-16 place-items-center rounded-full" style={{ background: "conic-gradient(#ff8a00 0 245deg, rgb(255 255 255 / 0.12) 0)" }}>
                      <div className="grid h-12 w-12 place-items-center rounded-full bg-night-900 text-sm font-extrabold">68%</div>
                    </div>
                    <div className="space-y-1.5 text-[10px] font-semibold">
                      <p className="rounded-lg bg-white/10 px-2 py-1">🔥 5 day streak</p>
                      <p className="rounded-lg bg-white/10 px-2 py-1">✅ 12 tests done</p>
                    </div>
                  </div>
                  <div className="mt-3 rounded-xl bg-gradient-to-r from-accent-400 to-accent-500 py-2 text-center text-xs font-extrabold text-night-900">Next personalised mock</div>
                </div>
                <div className="space-y-2 p-3">
                  <div className="rounded-2xl bg-white p-2.5 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-500">Recent tests</p>
                    <div className="mt-1.5 flex h-14 items-end gap-1.5">
                      {[40, 52, 48, 61, 68].map((h, i) => (
                        <div key={i} className={`flex-1 rounded-md ${i === 4 ? "bg-gradient-to-t from-accent-500 to-accent-300" : "bg-gradient-to-t from-brand-500 to-brand-300"}`} style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl bg-white p-2.5 shadow-sm">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-red-500 text-[10px] font-bold text-white">!</span>
                    <p className="text-[10px] font-bold leading-tight">Most common mistake: <span className="text-red-600">Rushed</span></p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -right-3 top-3 rounded-2xl bg-white px-3 py-2 text-xs font-extrabold text-night-900 shadow-xl">+8 marks 📈</div>
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-2xl bg-accent-500 px-3 py-2 text-xs font-extrabold text-night-900 shadow-glow">Made for you ✨</div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 md:py-16">
        {/* How it works */}
        <section aria-labelledby="how-h">
          <p className="text-center text-sm font-bold uppercase tracking-widest text-brand-600">{t("How it works", "यह कैसे काम करता है")}</p>
          <h2 id="how-h" className="h1 mt-1 text-center">{t("Three simple steps", "तीन आसान कदम")}</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <li key={s.title} className="card relative animate-rise overflow-hidden" style={{ animationDelay: `${i * 90}ms` }}>
                  <span aria-hidden className="absolute -right-2 -top-4 text-8xl font-extrabold text-slate-100">{i + 1}</span>
                  <span aria-hidden className={`relative grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md ${s.tint}`}><Icon className="h-6 w-6" /></span>
                  <h3 className="relative mt-4 text-lg font-extrabold">{t(s.title, s.titleHi)}</h3>
                  <p className="relative mt-1 text-slate-600">{t(s.text, s.textHi)}</p>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Features */}
        <section aria-labelledby="feat-h">
          <h2 id="feat-h" className="h1 text-center">{t("What makes ExamMentor different", "ExamMentor अलग क्यों है")}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className={`card-link ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}>
                  <span aria-hidden className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100"><Icon className="h-5 w-5" /></span>
                  <h3 className="mt-3 font-extrabold text-slate-900">{t(f.title, f.titleHi)}</h3>
                  <p className="mt-1 text-sm text-slate-600">{t(f.text, f.textHi)}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Exam pattern + news */}
        <section className="grid items-start gap-4 lg:grid-cols-2">
          <div className="card">
            <h2 className="h2 flex items-center gap-2"><GraduationCap aria-hidden className="h-5 w-5 text-brand-600" /> {t("Exams on ExamMentor", "ExamMentor पर परीक्षाएँ")}</h2>
            <p className="muted mt-1">{t("Pick your exam after you sign up. More exams open as their question banks are checked.", "साइन अप के बाद अपनी परीक्षा चुनें। जैसे-जैसे सवाल जाँचे जाएँगे, और परीक्षाएँ खुलेंगी।")}</p>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {EXAMS.map((e) => (
                <li key={e.code} className={`flex items-center gap-3 rounded-2xl border p-3 ${e.open ? "border-accent-300 bg-accent-50/60" : "border-slate-200/70 bg-slate-50/60"}`}>
                  <span aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-lg ${e.tint} ${e.open ? "" : "opacity-60"}`}>{e.emoji}</span>
                  <span className="min-w-0">
                    <span className={`block text-sm font-extrabold ${e.open ? "text-slate-900" : "text-slate-500"}`}>{examName(e, lang)}</span>
                    <span className={`block text-[11px] font-bold ${e.open ? "text-emerald-700" : "text-slate-400"}`}>{e.open ? t("Mocks available now", "मॉक अभी उपलब्ध") : t("Coming soon", "जल्द आ रहा है")}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card" aria-labelledby="news-h">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 id="news-h" className="h2 flex items-center gap-2"><Bell aria-hidden className="h-5 w-5 text-sky-500" /> {t("Latest exam news", "परीक्षा की ताज़ा खबर")}</h2>
              <Link href="/news" className="link text-sm">{t("All updates", "सभी अपडेट")}</Link>
            </div>
            <NewsList items={news} lang={lang} empty={t("No updates yet. New exam notices will show here.", "अभी कोई अपडेट नहीं। नई सूचनाएँ यहाँ दिखेंगी।")} />
          </div>
        </section>

        {/* Final call to action */}
        <section className="hero text-center">
          <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-4xl">{t("Your next mark starts here.", "आपका अगला अंक यहीं से शुरू होता है।")}</h2>
          <p className="relative mx-auto mt-2 max-w-md text-white/75">{t("Discover your strengths, understand your mistakes and find out what to practise next.", "अपनी ताकत जानिए, अपनी गलतियाँ समझिए और जानिए आगे क्या अभ्यास करना है।")}</p>
          <div className="relative mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn-accent px-6 py-3.5 text-base">{t("Start my free test", "मेरा मुफ़्त टेस्ट शुरू करें")} <ArrowRight aria-hidden className="h-5 w-5" /></Link>
          </div>
          <p className="relative mt-3 text-sm font-semibold text-white/70">{t("Free during our pilot programme.", "शुरुआती दौर में मुफ़्त।")}</p>
          <ul className="relative mx-auto mt-6 flex max-w-lg flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-white/70">
            {[t("Works on any phone", "हर फ़ोन पर चलता है"), t("Answers saved as you go", "जवाब साथ-साथ सेव होते हैं"), t("Plain, simple words", "आसान, सरल शब्द")].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5"><CheckCircle2 aria-hidden className="h-4 w-4 text-emerald-300" />{t}</li>
            ))}
          </ul>
        </section>

        <p className="text-center text-xs text-slate-500">
          {t("This is a new tool and its effect on exam results has not been measured yet. It does not predict which topics will come in the real exam.", "यह एक नया टूल है और परीक्षा के नतीजों पर इसका असर अभी मापा नहीं गया है। यह नहीं बताता कि असली परीक्षा में कौन-से टॉपिक आएँगे।")}
        </p>
      </div>
    </div>
  );
}
