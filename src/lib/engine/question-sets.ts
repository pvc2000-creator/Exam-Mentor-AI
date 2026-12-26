/**
 * Puzzle and data-interpretation sets: several questions share one puzzle or table, and each stem carries a tag
 * such as "[Puzzle set 19, question 2 of 5]". A mock shows a set whole and in order, as the real paper does, or
 * not at all: a lone "question 2 of 5" confuses the student and wastes the reading time the set is built around.
 */

export type SetTag = { key: string; label: string; position: number; size: number };

const SET_TAG = /\[([^\]]*?\bset \d+), question (\d+) of (\d+)\]/i;

/** The set a question belongs to, or null. Labels are unique within a topic, so the key includes the topic. */
export function setTagOf(stem: string, topicId: string): SetTag | null {
  const m = SET_TAG.exec(stem);
  if (!m) return null;
  return { key: `${topicId}|${m[1]}`, label: m[1], position: Number(m[2]), size: Number(m[3]) };
}

export type SetSelected = { questionId: string; topicId: string; slotCategory: string; reason: string; previouslySeen: boolean };
export type SetPoolItem = { id: string; topicId: string; subjectId: string };

/**
 * Rebuilds a selection so every set it touches is either whole or gone, keeping each subject's number of seats.
 * Per subject, at most `maxShare` of the seats go to sets (unless nothing else can fill them); the seats a set
 * frees are filled with the subject's other selected questions first, then with unused questions that are not
 * in a set. A set that contains a mistake re-test is kept first. If a subject cannot be rebuilt, its questions
 * are left as they were.
 */
export function keepSetsTogether<T extends SetSelected>(
  selected: T[],
  pool: SetPoolItem[],
  tags: Map<string, SetTag>,
  opts: { rank: (id: string) => number; seen: (id: string) => boolean; maxShare?: number; make: (base: T, q: SetPoolItem, reason: string, previouslySeen: boolean) => T },
): T[] {
  const maxShare = opts.maxShare ?? 0.5;
  const poolMap = new Map(pool.map((q) => [q.id, q]));
  const members = new Map<string, SetPoolItem[]>();
  for (const q of pool) {
    const t = tags.get(q.id);
    if (t) members.set(t.key, [...(members.get(t.key) ?? []), q]);
  }
  for (const [k, arr] of members) members.set(k, arr.sort((a, b) => tags.get(a.id)!.position - tags.get(b.id)!.position));
  const whole = (key: string) => {
    const arr = members.get(key) ?? [];
    const size = arr.length ? tags.get(arr[0].id)!.size : 0;
    return arr.length === size && arr.every((q, i) => tags.get(q.id)!.position === i + 1);
  };
  if (!selected.some((s) => tags.has(s.questionId))) return selected;

  const subjectOf = (s: T) => poolMap.get(s.questionId)?.subjectId ?? `topic:${s.topicId}`;
  const subjects: string[] = [];
  const bySubject = new Map<string, T[]>();
  for (const s of selected) {
    const sub = subjectOf(s);
    if (!bySubject.has(sub)) { bySubject.set(sub, []); subjects.push(sub); }
    bySubject.get(sub)!.push(s);
  }
  const used = new Set(selected.map((s) => s.questionId));
  const out: T[] = [];

  for (const sub of subjects) {
    const items = bySubject.get(sub)!;
    const seats = items.length;
    const setItems = items.filter((s) => tags.has(s.questionId));
    if (setItems.length === 0) { out.push(...items); continue; }
    const isRetest = (s: T) => s.slotCategory === "MISTAKE_RETEST";
    // Sets in order of first appearance, those holding a re-test first.
    const keys: string[] = [];
    for (const s of [...setItems.filter(isRetest), ...setItems]) {
      const k = tags.get(s.questionId)!.key;
      if (!keys.includes(k)) keys.push(k);
    }
    const wholeKeys = keys.filter(whole);
    const sizeOf = (k: string) => members.get(k)!.length;
    const baseOf = (k: string) => setItems.find((s) => tags.get(s.questionId)!.key === k)!;
    const retestKeys = new Set(setItems.filter(isRetest).map((s) => tags.get(s.questionId)!.key));

    const chosen: string[] = [];
    let setSeats = 0;
    const cap = Math.floor(seats * maxShare);
    for (const k of wholeKeys) {
      const fitsCap = setSeats + sizeOf(k) <= cap || retestKeys.has(k);
      if (fitsCap && setSeats + sizeOf(k) <= seats) { chosen.push(k); setSeats += sizeOf(k); }
    }
    // Re-tests whose set cannot be shown whole stay as single questions.
    const loneRetests = setItems.filter((s) => isRetest(s) && !chosen.includes(tags.get(s.questionId)!.key));
    const nonSet = items.filter((s) => !tags.has(s.questionId));
    let remaining = seats - setSeats - loneRetests.length;
    const fill: T[] = [...loneRetests];
    for (const s of [...nonSet.filter(isRetest), ...nonSet.filter((x) => !isRetest(x))]) {
      if (remaining <= 0 && !isRetest(s)) continue;
      fill.push(s);
      remaining--;
    }
    const dropped = items.filter((s) => !fill.includes(s) && !(tags.has(s.questionId) && chosen.includes(tags.get(s.questionId)!.key)));
    for (const s of dropped) if (!tags.has(s.questionId)) used.delete(s.questionId);
    if (remaining > 0) {
      const dropTopics = new Set(dropped.map((s) => s.topicId));
      const spare = pool
        .filter((q) => !used.has(q.id) && !tags.has(q.id) && (poolMap.get(q.id)?.subjectId ?? "") === sub)
        .sort((a, b) => Number(dropTopics.has(b.topicId)) - Number(dropTopics.has(a.topicId)) || opts.rank(a.id) - opts.rank(b.id));
      const base = dropped[0] ?? items[0];
      for (const q of spare) {
        if (remaining <= 0) break;
        used.add(q.id);
        fill.push(opts.make({ ...base, slotCategory: "FALLBACK" }, q, "Takes the seat of a single question from a puzzle or data set, so sets are shown whole.", opts.seen(q.id)));
        remaining--;
      }
    }
    // Nothing else can fill the seats: show more whole sets, beyond the share.
    for (const k of wholeKeys) {
      if (remaining <= 0) break;
      if (chosen.includes(k) || sizeOf(k) > remaining) continue;
      chosen.push(k);
      remaining -= sizeOf(k);
    }
    const rebuilt: T[] = [];
    for (const k of chosen) {
      const base = baseOf(k);
      for (const q of members.get(k)!) {
        const had = setItems.find((s) => s.questionId === q.id);
        if (had) rebuilt.push(had);
        else {
          used.add(q.id);
          rebuilt.push(opts.make(base, q, `Part of the same ${tags.get(q.id)!.label.toLowerCase()} as another question in this mock.`, opts.seen(q.id)));
        }
      }
    }
    rebuilt.push(...fill);
    // Could not keep the seat count exactly: leave this subject as it was.
    if (rebuilt.length !== seats) {
      for (const s of rebuilt) if (!items.includes(s)) used.delete(s.questionId);
      for (const s of items) used.add(s.questionId);
      out.push(...items);
      continue;
    }
    out.push(...rebuilt);
  }
  return out;
}

/** Puts each set's questions next to each other, in set order, where its first question falls. */
export function groupSets<T extends { questionId: string }>(ordered: T[], tags: Map<string, SetTag>): T[] {
  const byKey = new Map<string, T[]>();
  for (const s of ordered) {
    const t = tags.get(s.questionId);
    if (t) byKey.set(t.key, [...(byKey.get(t.key) ?? []), s]);
  }
  const done = new Set<string>();
  const out: T[] = [];
  for (const s of ordered) {
    const t = tags.get(s.questionId);
    if (!t) { out.push(s); continue; }
    if (done.has(t.key)) continue;
    done.add(t.key);
    out.push(...byKey.get(t.key)!.sort((a, b) => tags.get(a.questionId)!.position - tags.get(b.questionId)!.position));
  }
  return out;
}
