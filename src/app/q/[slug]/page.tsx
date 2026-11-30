import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import {
  Award,
  Clock,
  FileQuestion,
  Lock,
  RotateCcw,
  Shuffle,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getTranslations } from "@/lib/i18n-server";
import { checkQuizAvailability } from "@/lib/quiz-engine";
import { Navbar } from "@/components/Navbar";
import { QuizStartCard } from "@/components/QuizStartCard";

export default async function QuizLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, user, { t }] = await Promise.all([
    params,
    getCurrentUser().catch(() => null),
    getTranslations(),
  ]);
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("quizforge_guest_token")?.value ?? null;

  const quiz = await prisma.quiz.findUnique({
    where: { slug },
    include: {
      owner: { select: { name: true } },
      questions: { select: { points: true } },
    },
  });

  if (!quiz) {
    notFound();
  }

  let attemptsCount = 0;
  let hasActiveAttempt = false;

  if (user || guestToken) {
    const identityWhere = user
      ? { quizId: quiz.id, userId: user.id }
      : { quizId: quiz.id, guestToken: guestToken! };

    const [total, active] = await Promise.all([
      prisma.quizAttempt.count({ where: identityWhere }),
      prisma.quizAttempt.findFirst({
        where: { ...identityWhere, status: "IN_PROGRESS" },
        select: { id: true, expiresAt: true },
      }),
    ]);

    attemptsCount = total;
    if (active && (!active.expiresAt || new Date() <= active.expiresAt)) {
      hasActiveAttempt = true;
    }
  }

  const availability = checkQuizAvailability(
    {
      status: quiz.status,
      visibility: quiz.visibility,
      startsAt: quiz.startsAt,
      endsAt: quiz.endsAt,
      maxAttempts: quiz.maxAttempts,
      ownerId: quiz.ownerId,
    },
    {
      userId: user?.id ?? null,
      completedOrActiveAttemptsCount: hasActiveAttempt
        ? Math.max(0, attemptsCount - 1)
        : attemptsCount,
    }
  );

  const totalPoints = quiz.questions.reduce((sum, q) => sum + q.points, 0);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-border bg-surface overflow-hidden shadow-sm">
          {quiz.coverImageUrl && (
            <div className="h-52 w-full bg-surface-muted border-b border-border overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={quiz.coverImageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="p-6 sm:p-10 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground mb-3">
                <span>
                  {t.home.by} {quiz.owner.name}
                </span>
                {quiz.visibility === "PRIVATE" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 text-foreground">
                    <Lock className="h-3 w-3" /> {t.dashboard.visPrivate}
                  </span>
                )}
                {quiz.status !== "PUBLISHED" && (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-700 dark:text-amber-300">
                    {t.dashboard.statusDraft}
                  </span>
                )}
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                {quiz.title}
              </h1>
              {quiz.description && (
                <p className="mt-3 text-base text-muted-foreground leading-relaxed">
                  {quiz.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-border bg-background p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <FileQuestion className="h-3.5 w-3.5 text-brand" />
                  <span>{t.quiz.questions}</span>
                </div>
                <p className="mt-1 text-lg font-bold text-foreground">
                  {quiz.questions.length}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-brand" />
                  <span>{t.quiz.timeLimit}</span>
                </div>
                <p className="mt-1 text-lg font-bold text-foreground">
                  {quiz.timeLimitMinutes
                    ? `${quiz.timeLimitMinutes} ${t.home.min}`
                    : t.quiz.unlimited}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Award className="h-3.5 w-3.5 text-brand" />
                  <span>{t.quiz.passing}</span>
                </div>
                <p className="mt-1 text-lg font-bold text-foreground">
                  {quiz.passingScore}%
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <RotateCcw className="h-3.5 w-3.5 text-brand" />
                  <span>{t.quiz.attempts}</span>
                </div>
                <p className="mt-1 text-lg font-bold text-foreground">
                  {quiz.maxAttempts
                    ? `${attemptsCount}/${quiz.maxAttempts}`
                    : t.quiz.unlimited}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span>
                {t.quiz.totalPoints}: {totalPoints}
              </span>
              {(quiz.shuffleQuestions || quiz.shuffleOptions) && (
                <span className="inline-flex items-center gap-1">
                  <Shuffle className="h-3.5 w-3.5" /> {t.quiz.randomized}
                </span>
              )}
              {!quiz.allowBackNavigation && (
                <span>{t.quiz.forwardOnly}</span>
              )}
            </div>

            <div className="pt-2 border-t border-border">
              <QuizStartCard
                slug={quiz.slug}
                isAuthenticated={Boolean(user)}
                hasActiveAttempt={hasActiveAttempt}
                allowed={availability.allowed}
                blockedReason={
                  availability.allowed ? undefined : availability.reason
                }
                blockedMessage={
                  availability.allowed ? undefined : availability.message
                }
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
