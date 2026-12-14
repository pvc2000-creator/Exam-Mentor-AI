import { requirePageUser } from "@/lib/server/auth";
import { PageHeader } from "@/components/ui";
import { StartMockButton } from "@/components/StartMockButton";
import { ErrorLogView } from "@/components/ErrorLogView";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "My error log · ExamMentor AI" };

export default async function ErrorsPage() {
  const user = await requirePageUser();
  const t = await getT();
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("My error log")}
        subtitle={t("Every wrong answer you marked after a mock. Your next personalised mock re-tests these mistakes and focuses on the topics where they happen most.")}
        action={<StartMockButton type="ADAPTIVE_WEAKNESS" label={t("Personalised mock from my mistakes")} />}
      />
      <ErrorLogView userId={user.id} />
    </div>
  );
}
