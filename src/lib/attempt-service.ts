import { prisma } from "@/lib/prisma";
import { gradeAttempt, type GradableQuestion } from "@/lib/quiz-engine";

export async function finalizeAttempt(
  attemptId: string,
  options?: { forceTimeout?: boolean }
) {
  return prisma.$transaction(async (tx) => {
    const attempt = await tx.quizAttempt.findUnique({
      where: { id: attemptId },
      include: {
        quiz: {
          include: {
            questions: {
              include: { options: true },
            },
          },
        },
        answers: true,
      },
    });

    if (!attempt) {
      return null;
    }

    if (attempt.status !== "IN_PROGRESS") {
      return attempt;
    }

    const now = new Date();
    const isTimedOut =
      options?.forceTimeout ||
      (attempt.expiresAt !== null && now > attempt.expiresAt);
    const nextStatus = isTimedOut ? "TIMED_OUT" : "SUBMITTED";

    // Atomic conditional update to prevent concurrent double-submission races
    const claimed = await tx.quizAttempt.updateMany({
      where: {
        id: attemptId,
        status: "IN_PROGRESS",
      },
      data: {
        status: nextStatus,
        submittedAt: now,
      },
    });

    if (claimed.count === 0) {
      // Another concurrent request already finalized this attempt
      return tx.quizAttempt.findUnique({
        where: { id: attemptId },
        include: {
          quiz: { include: { questions: { include: { options: true } } } },
          answers: true,
        },
      });
    }

    const gradableQuestions: GradableQuestion[] = attempt.quiz.questions.map(
      (q) => ({
        id: q.id,
        type: q.type,
        points: q.points,
        options: q.options.map((o) => ({
          id: o.id,
          text: o.text,
          isCorrect: o.isCorrect,
        })),
      })
    );

    const summary = gradeAttempt(
      gradableQuestions,
      attempt.answers.map((a) => ({
        questionId: a.questionId,
        selectedOptionIds: a.selectedOptionIds,
        textAnswer: a.textAnswer,
      })),
      attempt.quiz.passingScore
    );

    // Persist per-question grading results
    for (const qRes of summary.questionResults) {
      const existingAns = attempt.answers.find(
        (a) => a.questionId === qRes.questionId
      );
      if (existingAns) {
        await tx.submittedAnswer.update({
          where: { id: existingAns.id },
          data: {
            isCorrect: qRes.isCorrect,
            pointsEarned: qRes.pointsEarned,
          },
        });
      } else {
        await tx.submittedAnswer.create({
          data: {
            attemptId,
            questionId: qRes.questionId,
            selectedOptionIds: [],
            isCorrect: qRes.isCorrect,
            pointsEarned: qRes.pointsEarned,
          },
        });
      }
    }

    return tx.quizAttempt.update({
      where: { id: attemptId },
      data: {
        score: summary.score,
        maxScore: summary.maxScore,
        percentage: summary.percentage,
        passed: summary.passed,
      },
      include: {
        quiz: { include: { questions: { include: { options: true } } } },
        answers: true,
      },
    });
  });
}
