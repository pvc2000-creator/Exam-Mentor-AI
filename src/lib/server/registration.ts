/**
 * Who may create an account. REGISTRATION_MODE:
 *   open   – anyone (local development default)
 *   invite – the sign-up form asks for INVITE_CODE (compared in constant time)
 *   closed – no self sign-up; accounts are created with `npm run student:create`
 * In production an unset mode means "closed", so a forgotten setting never opens the app to the public.
 */
import { createHash, timingSafeEqual } from "node:crypto";

export type RegistrationMode = "open" | "invite" | "closed";

export function registrationMode(): RegistrationMode {
  const m = (process.env.REGISTRATION_MODE ?? "").trim().toLowerCase();
  if (m === "open" || m === "invite" || m === "closed") {
    // An invite mode without a configured code would let nobody in; treat it as closed.
    if (m === "invite" && !(process.env.INVITE_CODE ?? "").trim()) return "closed";
    return m;
  }
  return process.env.NODE_ENV === "production" ? "closed" : "open";
}

export function inviteCodeMatches(given: unknown) {
  const expected = (process.env.INVITE_CODE ?? "").trim();
  if (!expected || typeof given !== "string") return false;
  const a = createHash("sha256").update(given.trim()).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
