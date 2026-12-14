"use client";

import { useActionState } from "react";
import { deleteAccountAction, type DeleteState } from "@/app/actions/account";
import { useT } from "./Lang";

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccountAction, undefined);
  const t = useT();
  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="label" htmlFor="del-password">{t("Your password")}</label>
        <input id="del-password" name="password" type="password" autoComplete="current-password" className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="del-confirm">{t("Type DELETE to confirm")}</label>
        <input id="del-confirm" name="confirm" className="input" required pattern="DELETE" />
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-600">{t(state.error)}</p>}
      <button type="submit" className="btn-danger" disabled={pending}>{pending ? t("Deleting…") : t("Permanently delete my account")}</button>
    </form>
  );
}
