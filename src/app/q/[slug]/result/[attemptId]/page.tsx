import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
  ArrowRight,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getTranslations } from "@/lib/i18n-server";
import { Navbar } from "@/components/Navbar";

export default async function ResultPage({
  params,
}: {
  params: Promise<{ slug: string; attemptId: string }>;
}) {
  const [{ slug, attemptId }, user, { t }] = await Promise.all([
    params,
    getCurrentUser().catch(() => null),
    getTranslations(),
  ]);
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("quizforge_guest_token")?.value ?? null;

  const attempt = await prisma.quizAttempt.findUnique({
    where: { id: attemptId },
    include: {
      quiz: {
        include: {
          questions: {
            include: {
              options: { orderBy: { order: "asc" } },
            },
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt || attempt.quiz.slug !== slug) {
    notFound();
  }

  const isOwner = user?.id === attempt.quiz.ownerId;
  const isParticipant =
    (attempt.userId && user?.id === attempt.userId) ||
    (attempt.guestToken && guestToken === attempt.guestToken);

  if (!isOwner && !isParticipant) {
    redirect(`/q/${slug}`);
  }

  if (attempt.status === "IN_PROGRESS") {
    redirect(`/q/${slug}/attempt/${attemptId}`);
  }

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const questionMap = new Map(attempt.quiz.questions.map((q) => [q.id, q]));

  const orderedQuestions = attempt.questionOrder
    .map((id) => questionMap.get(id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  const durationSeconds =
    attempt.submittedAt && attempt.startedAt
      ? Math.max(
          0,
          Math.round(
            (attempt.submittedAt.getTime() - attempt.startedAt.getTime()) / 1000
          )
        )
      : 0;
  const mins = Math.floor(durationSeconds / 60);
  const secs = durationSeconds % 60;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (attempt.percentage / 100) * circumference;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 space-y-8">
        {/* Score Summary Card */}
        <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center gap-8">
            <div className="relative flex items-center justify-center shrink-0">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-surface-muted"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={
                    attempt.passed ? "text-emerald-500" : "text-red-500"
                  }
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-2xl font-extrabold text-foreground">
                  {Math.round(attempt.percentage)}%
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.quiz.scoreLabel}
                </p>
              </div>
            </div>

            <div className="flex-1 text-center sm:text-start space-y-3">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    attempt.passed
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-red-500/15 text-red-700 dark:text-red-300"
                  }`}
                >
                  {attempt.passed ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                      {t.quiz.passedBadge}
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" /> {t.quiz.failedBadge}
                    </>
                  )}
                </span>
                {attempt.status === "TIMED_OUT" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <Clock className="h-3.5 w-3.5" /> {t.quiz.timedOutBadge}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                {attempt.quiz.title}
              </h1>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-5 text-sm text-muted-foreground">
                <span>
                  {t.quiz.pointsLabel}:{" "}
                  <strong className="text-foreground">
                    {attempt.score} / {attempt.maxScore}
                  </strong>
                </span>
                <span>
                  {t.quiz.passing}:{" "}
                  <strong className="text-foreground">
                    {attempt.quiz.passingScore}%
                  </strong>
                </span>
                <span>
                  {t.quiz.timeLabel}:{" "}
                  <strong className="text-foreground">
                    {mins}m {secs}s
                  </strong>
                </span>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                <Link
                  href={`/q/${attempt.quiz.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.quiz.overviewBtn}</span>
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground hover:bg-surface-muted transition-colors"
                >
                  <span>{t.quiz.exploreMore}</span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Question Breakdown */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">
            {t.quiz.breakdownTitle}
          </h2>

          {orderedQuestions.map((q, idx) => {
            const ans = answerMap.get(q.id);
            const selectedIds = new Set(ans?.selectedOptionIds ?? []);
            const isCorrect = ans?.isCorrect ?? false;
            const revealCorrect = attempt.quiz.showExplanations || isOwner;

            return (
              <div
                key={q.id}
                className="rounded-2xl border border-border bg-surface p-6 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isCorrect
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-red-500/15 text-red-700 dark:text-red-300"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <h3 className="text-base font-semibold text-foreground">
                      {q.prompt}
                    </h3>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                    {ans?.pointsEarned ?? 0}/{q.points} {t.editor.points}
                  </span>
                </div>

                {q.type === "SHORT_ANSWER" ? (
                  <div className="space-y-2">
                    <div className="rounded-xl border border-border bg-background p-3.5 text-sm">
                      <span className="text-xs font-semibold text-muted-foreground block mb-1">
                        {t.quiz.yourAnswer}:
                      </span>
                      <p className="text-foreground whitespace-pre-wrap">
                        {ans?.textAnswer?.trim() || t.quiz.noAnswer}
                      </p>
                    </div>
                    {revealCorrect && q.options.length > 0 && (
                      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-sm text-emerald-800 dark:text-emerald-200">
                        <span className="text-xs font-semibold block mb-1">
                          {t.quiz.modelAnswer}:
                        </span>
                        <p>{q.options.map((o) => o.text).join(" / ")}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const wasSelected = selectedIds.has(opt.id);

                      let style =
                        "border-border bg-background text-foreground";
                      if (revealCorrect && opt.isCorrect) {
                        style =
                          "border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200";
                      } else if (wasSelected && !isCorrect) {
                        style =
                          "border-red-500/50 bg-red-500/10 text-red-800 dark:text-red-200";
                      }

                      return (
                        <div
                          key={opt.id}
                          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm ${style}`}
                        >
                          <span>{opt.text}</span>
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            {wasSelected && <span>{t.quiz.yourAnswer}</span>}
                            {revealCorrect && opt.isCorrect && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {attempt.quiz.showExplanations && q.explanation && (
                  <div className="rounded-xl border border-brand/20 bg-brand-soft/40 p-3.5 text-sm text-foreground">
                    <span className="font-semibold text-brand">
                      {t.quiz.explanation}{" "}
                    </span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
