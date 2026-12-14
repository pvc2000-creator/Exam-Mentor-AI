/**
 * Every English line kept in tables outside the pages (mistake types, result words, labels...).
 * The Hindi check test uses this list, so a new line added to one of these tables without Hindi fails the test.
 */
import { MISTAKE_WORDS, PATTERN_WORDS, SLOT_WORDS, SPEED_WORDS, TODO_HOW, patternStrength, scoreVerdict, strengthWord } from "../result-words";
import { MOCK_TYPE_LABEL, STATE_HELP, STATE_LABEL, originLabel } from "../labels";
import { STUDENT_ERROR_ADVICE, STUDENT_ERROR_INFO } from "../engine/student-errors";
import { ERROR_LABEL } from "../engine/errors";
import { EXAMS } from "../exams";
import { NEWS_LABEL } from "../server/news";

export const MILESTONE_KINDS = ["mastery achieved", "retention confirmed", "mastery lost", "became weak"];
export const DIFFICULTY_WORDS = ["easy", "medium", "hard"];

export function tableLines(): string[] {
  const out: string[] = [];
  for (const w of [...Object.values(MISTAKE_WORDS), ...Object.values(PATTERN_WORDS)]) out.push(w.name, w.means, w.why, ...w.fix);
  for (const w of Object.values(SPEED_WORDS)) out.push(w.name, w.means, w.why, w.fix);
  out.push(...Object.values(SLOT_WORDS), ...Object.values(TODO_HOW).flat());
  out.push(...Object.values(MOCK_TYPE_LABEL), ...Object.values(STATE_LABEL), ...Object.values(STATE_HELP));
  for (const i of Object.values(STUDENT_ERROR_INFO)) out.push(i.label, i.hint);
  out.push(...Object.values(STUDENT_ERROR_ADVICE), ...Object.values(ERROR_LABEL), ...Object.values(NEWS_LABEL));
  for (const p of [0, 45, 65, 80]) out.push(scoreVerdict(p).title, scoreVerdict(p).line);
  for (const a of [null, 0.1, 0.4, 0.6, 0.9]) out.push(strengthWord(a).text);
  out.push(patternStrength("recurring").text, patternStrength("possible").text);
  for (const [o, s] of [["OFFICIAL_PREVIOUS_YEAR", ""], ["SYNTHETIC_TEMPLATE", ""], ["AI_AUTHORED", "VERIFIED"], ["AI_AUTHORED", "PROVISIONAL"], ["SOURCE_MATERIAL", ""], ["HUMAN_AUTHORED", ""]]) out.push(originLabel(o, s).text);
  out.push(...EXAMS.map((e) => e.name), ...MILESTONE_KINDS, ...DIFFICULTY_WORDS);
  return [...new Set(out)];
}
