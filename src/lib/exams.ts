/**
 * Exams the platform covers. Only exams marked `open` have mocks today; the others are shown as
 * "coming soon" so students can see where the platform is going.
 */
export type ExamInfo = { code: string; name: string; nameHi: string; short: string; body: string; open: boolean; tint: string; emoji: string };

export const EXAMS: ExamInfo[] = [
  { code: "MP_POLICE_CONSTABLE", name: "MP Police Constable", nameHi: "एमपी पुलिस कॉन्स्टेबल", short: "MP Constable", body: "MPESB", open: true, tint: "from-accent-400 to-accent-600", emoji: "🛡️" },
  { code: "UPSC_CSE", name: "UPSC Civil Services", nameHi: "यूपीएससी सिविल सेवा", short: "UPSC", body: "UPSC", open: false, tint: "from-brand-500 to-brand-800", emoji: "🏛️" },
  { code: "MPPSC", name: "MPPSC State Services", nameHi: "एमपीपीएससी राज्य सेवा", short: "MPPSC", body: "MPPSC", open: false, tint: "from-emerald-400 to-teal-600", emoji: "📜" },
  { code: "UPPSC", name: "UPPSC PCS", nameHi: "यूपीपीएससी पीसीएस", short: "UPPSC", body: "UPPSC", open: false, tint: "from-pink-400 to-rose-600", emoji: "⚖️" },
  { code: "RAILWAYS", name: "Railways (RRB)", nameHi: "रेलवे (आरआरबी)", short: "Railways", body: "RRB", open: false, tint: "from-sky-400 to-cyan-600", emoji: "🚆" },
  { code: "BANKING", name: "Banking (IBPS, SBI)", nameHi: "बैंकिंग (आईबीपीएस, एसबीआई)", short: "Banking", body: "IBPS / SBI", open: false, tint: "from-violet-400 to-violet-700", emoji: "🏦" },
];

/** The exam name in the chosen language. */
export const examName = (e: ExamInfo, lang: "EN" | "HI") => (lang === "HI" ? e.nameHi : e.name);

export const examByCode = (code: string | null | undefined) => EXAMS.find((e) => e.code === code);
