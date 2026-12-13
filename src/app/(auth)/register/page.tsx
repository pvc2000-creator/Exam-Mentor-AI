import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/server/auth";
import { registrationMode } from "@/lib/server/registration";

export const dynamic = "force-dynamic";

export const metadata = { title: "Create account · ExamMentor AI" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  const mode = registrationMode();
  if (mode === "closed")
    return (
      <div className="mx-auto max-w-md">
        <div className="card">
          <h1 className="h1 mb-1">Sign-up is closed</h1>
          <p className="muted">This is a private trial. Ask your mentor to create an account for you, then <a className="text-brand-600 underline" href="/login">sign in</a>.</p>
        </div>
      </div>
    );
  return (
    <div className="mx-auto max-w-md">
      <div className="card animate-pop overflow-hidden">
        <div className="hero -mx-4 -mt-4 mb-6 rounded-b-none rounded-t-3xl px-5 py-6 sm:-mx-6 sm:-mt-6 sm:px-6">
          <p className="relative text-xs font-bold uppercase tracking-widest text-accent-300">Welcome</p>
          <h1 className="relative mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Create your account</h1>
          <p className="relative mt-1 text-sm text-white/70">Your progress is private to you. Nothing is shared with other students.</p>
        </div>
        <RegisterForm needsInvite={mode === "invite"} />
      </div>
    </div>
  );
}
