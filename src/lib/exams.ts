/**
 * Exams the platform covers. Exams marked `open` have mocks; any others are shown as "coming soon".
 * Railways starts with RRB NTPC CBT 1 and Banking with IBPS PO Prelims (see data/exam-config).
 */
export type ExamInfo = { code: string; name: string; nameHi: string; short: string; body: string; open: boolean; tint: string; emoji: string };

export const EXAMS: ExamInfo[] = [
  { code: "MP_POLICE_CONSTABLE", name: "MP Police Constable", nameHi: "एमपी पुलिस कॉन्स्टेबल", short: "MP Constable", body: "MPESB", open: true, tint: "from-accent-400 to-accent-600", emoji: "🛡️" },
  { code: "UPSC_CSE", name: "UPSC Civil Services", nameHi: "यूपीएससी सिविल सेवा", short: "UPSC", body: "UPSC", open: true, tint: "from-brand-500 to-brand-800", emoji: "🏛️" },
  { code: "MPPSC", name: "MPPSC State Services", nameHi: "एमपीपीएससी राज्य सेवा", short: "MPPSC", body: "MPPSC", open: true, tint: "from-emerald-400 to-teal-600", emoji: "📜" },
  { code: "UPPSC", name: "UPPSC PCS", nameHi: "यूपीपीएससी पीसीएस", short: "UPPSC", body: "UPPSC", open: true, tint: "from-pink-400 to-rose-600", emoji: "⚖️" },
  { code: "RAILWAYS", name: "Railways (RRB NTPC)", nameHi: "रेलवे (आरआरबी एनटीपीसी)", short: "Railways", body: "RRB", open: true, tint: "from-sky-400 to-cyan-600", emoji: "🚆" },
  { code: "BANKING", name: "Banking (IBPS PO)", nameHi: "बैंकिंग (आईबीपीएस पीओ)", short: "Banking", body: "IBPS", open: true, tint: "from-violet-400 to-violet-700", emoji: "🏦" },
];

/** The exam name in the chosen language. */
export const examName = (e: ExamInfo, lang: "EN" | "HI") => (lang === "HI" ? e.nameHi : e.name);

export const examByCode = (code: string | null | undefined) => EXAMS.find((e) => e.code === code);

/** The exam whose syllabus and mocks a student sees: their chosen exam if it is open, otherwise MP Constable. */
export const DEFAULT_EXAM_CODE = "MP_POLICE_CONSTABLE";
export const activeExamCode = (code: string | null | undefined) => (examByCode(code)?.open ? code! : DEFAULT_EXAM_CODE);
