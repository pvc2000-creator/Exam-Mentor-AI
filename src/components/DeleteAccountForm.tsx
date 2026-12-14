"use client";

import { useActionState } from "react";
import { deleteAccountAction, type DeleteState } from "@/app/actions/account";
import { tr, type Lang } from "@/lib/i18n";

export function DeleteAccountForm({ lang = "EN" }: { lang?: Lang }) {
  const t = (en: string, hi: string) => tr(lang, en, hi);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccountAction, undefined);
  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="label" htmlFor="del-password">{t("Your password", "आपका पासवर्ड")}</label>
        <input id="del-password" name="password" type="password" autoComplete="current-password" className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="del-confirm">{t("Type DELETE to confirm", "पक्का करने के लिए अंग्रेज़ी में DELETE लिखें")}</label>
        <input id="del-confirm" name="confirm" className="input" required pattern="DELETE" />
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="btn-danger" disabled={pending}>{pending ? t("Deleting…", "हटाया जा रहा है…") : t("Permanently delete my account", "मेरा खाता हमेशा के लिए हटाएँ")}</button>
    </form>
  );
}
