import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { finalizeAttempt } from "@/lib/attempt-service";
import { QuizRunner, type RunnerQuestion } from "@/components/QuizRunner";

export default async function AttemptPage({
  params,
}: {
  params: Promise<{ slug: string; attemptId: string }>;
}) {
  const { slug, attemptId } = await params;
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("quizforge_guest_token")?.value ?? null;

  const attempt = await prisma.quizAttempt.findUnique({
    where: { id: attemptId },
    include: {
      quiz: {
        include: {
          questions: {
            include: {
              options: {
                select: { id: true, text: true, order: true },
              },
            },
          },
        },
      },
      answers: {
        select: {
          questionId: true,
          selectedOptionIds: true,
          textAnswer: true,
        },
      },
    },
  });

  if (!attempt || attempt.quiz.slug !== slug) {
    notFound();
  }

  const isAuthorized =
    (attempt.userId && user?.id === attempt.userId) ||
    (attempt.guestToken && guestToken === attempt.guestToken);

  if (!isAuthorized) {
    redirect(`/q/${slug}`);
  }

  if (attempt.status !== "IN_PROGRESS") {
    redirect(`/q/${slug}/result/${attemptId}`);
  }

  if (attempt.expiresAt && new Date() > attempt.expiresAt) {
    await finalizeAttempt(attemptId, { forceTimeout: true });
    redirect(`/q/${slug}/result/${attemptId}`);
  }

  const questionMap = new Map(attempt.quiz.questions.map((q) => [q.id, q]));
  const optionOrders = (attempt.optionOrders ?? {}) as Record<
    string,
    string[]
  >;

  const orderedQuestions: RunnerQuestion[] = attempt.questionOrder
    .map((qId) => questionMap.get(qId))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .map((q) => {
      const optMap = new Map(q.options.map((o) => [o.id, o]));
      const orderedOptIds =
        optionOrders[q.id] ?? q.options.map((o) => o.id);
      const opts = orderedOptIds
        .map((oId) => optMap.get(oId))
        .filter((o): o is NonNullable<typeof o> => Boolean(o))
        .map((o) => ({ id: o.id, text: o.text }));

      return {
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        points: q.points,
        options: opts,
      };
    });

  const initialAnswers: Record<string, string[]> = {};
  const initialTextAnswers: Record<string, string> = {};
  for (const ans of attempt.answers) {
    initialAnswers[ans.questionId] = ans.selectedOptionIds;
    if (ans.textAnswer) {
      initialTextAnswers[ans.questionId] = ans.textAnswer;
    }
  }

  return (
    <QuizRunner
      attemptId={attempt.id}
      quizSlug={attempt.quiz.slug}
      quizTitle={attempt.quiz.title}
      allowBackNavigation={attempt.quiz.allowBackNavigation}
      expiresAtIso={attempt.expiresAt ? attempt.expiresAt.toISOString() : null}
      questions={orderedQuestions}
      initialAnswers={initialAnswers}
      initialTextAnswers={initialTextAnswers}
    />
  );
}
