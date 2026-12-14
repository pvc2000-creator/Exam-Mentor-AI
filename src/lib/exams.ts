/**
 * Exams the platform covers. Only exams marked `open` have mocks today; the others are shown as
 * "coming soon" so students can see where the platform is going.
 */
import { tx } from "./i18n/core";

export type ExamInfo = { code: string; name: string; short: string; body: string; open: boolean; tint: string; emoji: string };

export const EXAMS: ExamInfo[] = [
  { code: "MP_POLICE_CONSTABLE", name: tx("MP Police Constable"), short: "MP Constable", body: "MPESB", open: true, tint: "from-accent-400 to-accent-600", emoji: "🛡️" },
  { code: "UPSC_CSE", name: tx("UPSC Civil Services"), short: "UPSC", body: "UPSC", open: false, tint: "from-brand-500 to-brand-800", emoji: "🏛️" },
  { code: "MPPSC", name: tx("MPPSC State Services"), short: "MPPSC", body: "MPPSC", open: false, tint: "from-emerald-400 to-teal-600", emoji: "📜" },
  { code: "UPPSC", name: tx("UPPSC PCS"), short: "UPPSC", body: "UPPSC", open: false, tint: "from-pink-400 to-rose-600", emoji: "⚖️" },
  { code: "RAILWAYS", name: tx("Railways (RRB)"), short: "Railways", body: "RRB", open: false, tint: "from-sky-400 to-cyan-600", emoji: "🚆" },
  { code: "BANKING", name: tx("Banking (IBPS, SBI)"), short: "Banking", body: "IBPS / SBI", open: false, tint: "from-violet-400 to-violet-700", emoji: "🏦" },
];

export const examByCode = (code: string | null | undefined) => EXAMS.find((e) => e.code === code);
