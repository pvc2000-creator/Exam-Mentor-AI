import { requirePageUser } from "@/lib/server/auth";
import { getAppReview } from "@/lib/server/app-reviews";
import { Card, PageHeader } from "@/components/ui";
import { ReviewForm } from "@/components/ReviewForm";
import { getLang } from "@/lib/server/lang";
import { tr } from "@/lib/i18n";

export const metadata = { title: "Give your review · ExamMentor AI" };
export const dynamic = "force-dynamic";

/** Students tell us how happy they are with the app. One review each; they can change it any time. */
export default async function FeedbackPage() {
  const user = await requirePageUser();
  const [lang, saved] = await Promise.all([getLang(), getAppReview(user.id)]);
  const t = (en: string, hi: string) => tr(lang, en, hi);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={t("Give your review", "अपना रिव्यू दें")}
        subtitle={t("Tell us honestly how ExamMentor is working for you. It takes less than a minute.", "सच-सच बताइए कि ExamMentor आपके लिए कैसा है। इसमें एक मिनट से भी कम लगेगा।")}
      />
      <Card>
        <ReviewForm lang={lang} saved={saved ? { rating: saved.rating, recommend: saved.recommend, comment: saved.comment, improve: saved.improve } : null} />
      </Card>
    </div>
  );
}
