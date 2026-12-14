import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="mx-auto max-w-md py-10 text-center">
      <h1 className="h1">{t("Page not found")}</h1>
      <p className="muted mt-2">{t("This page does not exist or was moved.")}</p>
      <Link href="/dashboard" className="btn-primary mt-5">{t("Go to dashboard")}</Link>
    </div>
  );
}
