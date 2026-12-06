import { requirePageUser } from "@/lib/server/auth";
import { PageHeader } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { ErrorLogView } from "@/components/ErrorLogView";

export const metadata = { title: "My error log · ExamMentor AI" };

export default async function ErrorsPage() {
  const user = await requirePageUser();
  return (
    <div className="space-y-6">
      <PageHeader
        title="My error log"
        subtitle="Every wrong answer you marked after a mock. Your next personalised mock re-tests these mistakes and focuses on the topics where they happen most."
        action={<StartMockButton type="ADAPTIVE_WEAKNESS" label="Personalised mock from my mistakes" />}
      />
      <ErrorLogView userId={user.id} />
    </div>
  );
}
