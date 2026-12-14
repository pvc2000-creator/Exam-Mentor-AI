import Link from "next/link";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/server/lang";

export default async function NotFound() {
  const lang = await getLang();
  return (
    <div className="mx-auto max-w-md py-10 text-center">
      <h1 className="h1">{tr(lang, "Page not found", "यह पेज नहीं मिला")}</h1>
      <p className="muted mt-2">{tr(lang, "This page does not exist or was moved.", "यह पेज मौजूद नहीं है या कहीं और चला गया है।")}</p>
      <Link href="/dashboard" className="btn-primary mt-5">{tr(lang, "Go to dashboard", "डैशबोर्ड पर जाएँ")}</Link>
    </div>
  );
}
