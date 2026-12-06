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
      <div className="card">
        <h1 className="h1 mb-1">Create your account</h1>
        <p className="muted mb-6">Your learning profile is private to you. Nothing is shared with other students.</p>
        <RegisterForm needsInvite={mode === "invite"} />
      </div>
    </div>
  );
}
