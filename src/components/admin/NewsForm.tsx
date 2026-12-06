"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const CATS: Array<[string, string]> = [["VACANCY", "Vacancy"], ["APPLICATION", "Application"], ["ADMIT_CARD", "Admit card"], ["EXAM_DATE", "Exam date"], ["ANSWER_KEY", "Answer key"], ["RESULT", "Result"], ["SYLLABUS", "Syllabus"], ["OTHER", "Other update"]];

/** Admin form to post an exam news item that links to the official notice. */
export function NewsForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/admin/news", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: f.get("title"), titleHi: f.get("titleHi") || undefined, summary: f.get("summary") || undefined, category: f.get("category"),
        sourceUrl: f.get("sourceUrl"), sourceName: f.get("sourceName") || undefined, publishedOn: f.get("publishedOn"),
        isPinned: f.get("isPinned") === "on", isPublished: f.get("isPublished") === "on",
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: data.details?.join("; ") ?? data.error ?? "Could not save." });
    form.reset();
    setMsg({ ok: true, text: "Posted." });
    router.refresh();
  }
  const input = "mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm";
  return (
    <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-2">
      <label className="text-sm md:col-span-2">Headline (English)<input name="title" required minLength={5} maxLength={200} className={input} placeholder="MPESB releases admit cards for Police Constable exam" /></label>
      <label className="text-sm md:col-span-2">Headline (Hindi, optional)<input name="titleHi" maxLength={200} className={input} /></label>
      <label className="text-sm md:col-span-2">Short summary (optional)<textarea name="summary" maxLength={1000} rows={2} className={input} placeholder="What changed and what the student should do." /></label>
      <label className="text-sm">Type<select name="category" className={input} defaultValue="OTHER">{CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label className="text-sm">Date of the official notice<input name="publishedOn" type="date" required className={input} /></label>
      <label className="text-sm">Official link (https)<input name="sourceUrl" type="url" required className={input} placeholder="https://esb.mp.gov.in/..." /></label>
      <label className="text-sm">Source name (optional)<input name="sourceName" maxLength={100} className={input} placeholder="MPESB" /></label>
      <div className="flex flex-wrap items-center gap-4 text-sm md:col-span-2">
        <label className="flex items-center gap-2"><input type="checkbox" name="isPublished" defaultChecked /> Publish now</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="isPinned" /> Pin to top</label>
        <button className="btn-primary ml-auto" disabled={busy}>{busy ? "Posting…" : "Post news"}</button>
      </div>
      {msg && <p role="status" className={`text-sm md:col-span-2 ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
    </form>
  );
}
