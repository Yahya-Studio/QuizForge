import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  TrendingUp,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getTranslations } from "@/lib/i18n-server";
import { Navbar } from "@/components/Navbar";

export default async function QuizAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user, { t }] = await Promise.all([
    params,
    getCurrentUser(),
    getTranslations(),
  ]);
  if (!user) {
    redirect(`/login?callbackUrl=/dashboard/quizzes/${id}/analytics`);
  }

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: {
          submittedAnswers: {
            where: { attempt: { status: { not: "IN_PROGRESS" } } },
            select: { isCorrect: true },
          },
        },
      },
      attempts: {
        orderBy: { startedAt: "desc" },
        include: {
          user: { select: { name: true, email: true } },
        },
      },
    },
  });

  if (!quiz || quiz.ownerId !== user.id) {
    notFound();
  }

  const totalAttempts = quiz.attempts.length;
  const completedAttempts = quiz.attempts.filter(
    (a) => a.status !== "IN_PROGRESS"
  );
  const completedCount = completedAttempts.length;

  const completionRate =
    totalAttempts > 0
      ? Math.round((completedCount / totalAttempts) * 100)
      : 0;

  const avgScore =
    completedCount > 0
      ? Math.round(
          (completedAttempts.reduce((sum, a) => sum + a.percentage, 0) /
            completedCount) *
            10
        ) / 10
      : 0;

  const passCount = completedAttempts.filter((a) => a.passed).length;
  const passRate =
    completedCount > 0 ? Math.round((passCount / completedCount) * 100) : 0;

  const buckets = [
    { label: "0–19%", min: 0, max: 19.99, count: 0 },
    { label: "20–39%", min: 20, max: 39.99, count: 0 },
    { label: "40–59%", min: 40, max: 59.99, count: 0 },
    { label: "60–79%", min: 60, max: 79.99, count: 0 },
    { label: "80–100%", min: 80, max: 100, count: 0 },
  ];

  for (const att of completedAttempts) {
    const b = buckets.find(
      (bucket) => att.percentage >= bucket.min && att.percentage <= bucket.max
    );
    if (b) b.count += 1;
  }

  const maxBucketCount = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-muted transition-colors"
              aria-label={t.nav.dashboard}
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {t.analytics.title} {quiz.title}
              </h1>
              <p className="text-sm text-muted-foreground">
                {t.analytics.subtitle}
              </p>
            </div>
          </div>

          <Link
            href={`/dashboard/quizzes/${quiz.id}/edit`}
            className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted transition-colors"
          >
            {t.analytics.editQuiz}
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: t.analytics.totalParticipants,
              value: totalAttempts,
              icon: Users,
            },
            {
              label: t.analytics.completionRate,
              value: `${completionRate}%`,
              icon: CheckCircle2,
            },
            {
              label: t.analytics.avgScore,
              value: `${avgScore}%`,
              icon: TrendingUp,
            },
            { label: t.analytics.passRate, value: `${passRate}%`, icon: Award },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {kpi.label}
                </p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {kpi.value}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <kpi.icon className="h-5 w-5" />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Score Distribution Chart */}
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-base font-bold text-foreground mb-1">
              {t.analytics.scoreDist}
            </h2>
            <p className="text-xs text-muted-foreground mb-6">
              {t.analytics.scoreDistSub}
            </p>

            <div className="flex items-end justify-between gap-3 h-48 pt-4">
              {buckets.map((bucket) => {
                const heightPct = Math.round(
                  (bucket.count / maxBucketCount) * 100
                );
                return (
                  <div
                    key={bucket.label}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                  >
                    <span className="text-xs font-semibold text-foreground">
                      {bucket.count}
                    </span>
                    <div className="w-full max-w-[48px] bg-surface-muted rounded-t-lg h-full flex items-end overflow-hidden">
                      <div
                        className="w-full bg-brand rounded-t-lg transition-all duration-500"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Per-Question Accuracy */}
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-base font-bold text-foreground mb-1">
              {t.analytics.questionAccuracy}
            </h2>
            <p className="text-xs text-muted-foreground mb-5">
              {t.analytics.questionAccuracySub}
            </p>

            <div className="space-y-4 max-h-64 overflow-y-auto pe-1">
              {quiz.questions.map((q, idx) => {
                const totalAns = q.submittedAnswers.length;
                const correctAns = q.submittedAnswers.filter(
                  (a) => a.isCorrect
                ).length;
                const accuracy =
                  totalAns > 0 ? Math.round((correctAns / totalAns) * 100) : 0;

                return (
                  <div key={q.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground truncate max-w-[75%]">
                        Q{idx + 1}: {q.prompt}
                      </span>
                      <span className="font-semibold text-muted-foreground">
                        {accuracy}% ({correctAns}/{totalAns})
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          accuracy >= 70
                            ? "bg-emerald-500"
                            : accuracy >= 40
                            ? "bg-amber-500"
                            : "bg-red-500"
                        }`}
                        style={{ width: `${accuracy}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Participant Attempts Table */}
        <div className="rounded-2xl border border-border bg-surface shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h2 className="text-base font-bold text-foreground">
              {t.analytics.attemptsTable} ({totalAttempts})
            </h2>
          </div>

          {quiz.attempts.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              {t.analytics.noAttempts}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="border-b border-border bg-surface-muted/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-semibold">
                      {t.analytics.participantCol}
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      {t.analytics.statusCol}
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      {t.analytics.scoreCol}
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      {t.analytics.resultCol}
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      {t.analytics.startedCol}
                    </th>
                    <th className="px-5 py-3 font-semibold text-end">
                      {t.analytics.reportCol}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {quiz.attempts.map((att) => (
                    <tr key={att.id} className="hover:bg-surface-muted/40">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-foreground">
                          {att.user?.name ?? att.participantName ?? "Guest"}
                        </p>
                        {(att.user?.email || att.participantEmail) && (
                          <p className="text-xs text-muted-foreground">
                            {att.user?.email ?? att.participantEmail}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted-foreground">
                        {att.status === "IN_PROGRESS"
                          ? t.analytics.inProgress
                          : att.status === "TIMED_OUT"
                          ? t.analytics.timedOut
                          : t.analytics.submitted}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-foreground">
                        {att.status === "IN_PROGRESS"
                          ? "—"
                          : `${att.score}/${att.maxScore} (${att.percentage}%)`}
                      </td>
                      <td className="px-5 py-3.5">
                        {att.status === "IN_PROGRESS" ? (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        ) : (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              att.passed
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-red-500/15 text-red-700 dark:text-red-300"
                            }`}
                          >
                            {att.passed
                              ? t.dashboard.passed
                              : t.dashboard.failed}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted-foreground">
                        {new Date(att.startedAt).toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-end">
                        {att.status !== "IN_PROGRESS" && (
                          <Link
                            href={`/q/${quiz.slug}/result/${att.id}`}
                            className="text-xs font-semibold text-brand hover:underline"
                          >
                            {t.analytics.viewReport}
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
