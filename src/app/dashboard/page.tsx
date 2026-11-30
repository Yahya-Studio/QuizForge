import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, FileText, TrendingUp, Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "@/lib/i18n-server";
import { Navbar } from "@/components/Navbar";
import {
  DashboardClient,
  type DashboardQuizItem,
} from "@/components/DashboardClient";

export default async function DashboardPage() {
  const [user, { locale, t }] = await Promise.all([
    getCurrentUser(),
    getTranslations(),
  ]);
  if (!user) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const [quizzes, myAttempts] = await Promise.all([
    prisma.quiz.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { questions: true, attempts: true } },
      },
    }),
    prisma.quizAttempt.findMany({
      where: { userId: user.id, status: { not: "IN_PROGRESS" } },
      orderBy: { submittedAt: "desc" },
      take: 8,
      include: {
        quiz: { select: { title: true, slug: true } },
      },
    }),
  ]);

  const quizItems: DashboardQuizItem[] = quizzes.map((q) => ({
    id: q.id,
    slug: q.slug,
    title: q.title,
    description: q.description,
    status: q.status,
    visibility: q.visibility,
    timeLimitMinutes: q.timeLimitMinutes,
    passingScore: q.passingScore,
    questionCount: q._count.questions,
    attemptCount: q._count.attempts,
    updatedAt: q.updatedAt.toISOString(),
  }));

  const publishedCount = quizzes.filter((q) => q.status === "PUBLISHED").length;
  const totalAttempts = quizzes.reduce((acc, q) => acc + q._count.attempts, 0);

  const avgScoreAgg = await prisma.quizAttempt.aggregate({
    where: {
      quiz: { ownerId: user.id },
      status: { not: "IN_PROGRESS" },
    },
    _avg: { percentage: true },
  });

  const avgScore = avgScoreAgg._avg.percentage
    ? Math.round(avgScoreAgg._avg.percentage * 10) / 10
    : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {t.dashboard.welcome} {user.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.dashboard.subtitle}
          </p>
        </div>

        {/* Summary KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: t.dashboard.totalQuizzes,
              value: quizzes.length,
              icon: FileText,
            },
            {
              label: t.dashboard.published,
              value: publishedCount,
              icon: CheckCircle2,
            },
            {
              label: t.dashboard.totalAttempts,
              value: totalAttempts,
              icon: Users,
            },
            {
              label: t.dashboard.avgScore,
              value: `${avgScore}%`,
              icon: TrendingUp,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {stat.value}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <stat.icon className="h-5 w-5" />
              </div>
            </div>
          ))}
        </div>

        <DashboardClient quizzes={quizItems} locale={locale} />

        {/* Attempt History */}
        <section>
          <h2 className="text-xl font-bold text-foreground mb-4">
            {t.dashboard.recentAttempts}
          </h2>
          {myAttempts.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted-foreground">
              {t.dashboard.noAttempts}{" "}
              <Link
                href="/explore"
                className="text-brand font-medium hover:underline"
              >
                {t.nav.explore}
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
              <table className="w-full text-start text-sm">
                <thead className="border-b border-border bg-surface-muted/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-semibold">
                      {t.dashboard.quizCol}
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      {t.dashboard.scoreCol}
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      {t.dashboard.resultCol}
                    </th>
                    <th className="px-5 py-3 font-semibold">
                      {t.dashboard.submittedCol}
                    </th>
                    <th className="px-5 py-3 font-semibold text-end">
                      {t.dashboard.detailsCol}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myAttempts.map((att) => (
                    <tr key={att.id} className="hover:bg-surface-muted/40">
                      <td className="px-5 py-3.5 font-medium text-foreground">
                        {att.quiz.title}
                      </td>
                      <td className="px-5 py-3.5 text-foreground">
                        {att.score}/{att.maxScore} ({att.percentage}%)
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            att.passed
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-red-500/15 text-red-700 dark:text-red-300"
                          }`}
                        >
                          {att.passed ? t.dashboard.passed : t.dashboard.failed}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground">
                        {att.submittedAt
                          ? new Date(att.submittedAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-5 py-3.5 text-end">
                        <Link
                          href={`/q/${att.quiz.slug}/result/${att.id}`}
                          className="font-semibold text-brand hover:underline"
                        >
                          {t.dashboard.viewResults}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
