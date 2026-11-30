import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { saveAnswerSchema } from "@/lib/validations";
import { finalizeAttempt } from "@/lib/attempt-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const { attemptId } = await context.params;
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("quizforge_guest_token")?.value ?? null;

  const attempt = await prisma.quizAttempt.findUnique({
    where: { id: attemptId },
    include: {
      quiz: {
        include: {
          questions: {
            include: { options: { select: { id: true } } },
          },
        },
      },
    },
  });

  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  const isAuthorized =
    (attempt.userId && user?.id === attempt.userId) ||
    (attempt.guestToken && guestToken === attempt.guestToken);

  if (!isAuthorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json(
      { error: "This attempt has already been submitted" },
      { status: 409 }
    );
  }

  if (attempt.expiresAt && new Date() > attempt.expiresAt) {
    await finalizeAttempt(attemptId, { forceTimeout: true });
    return NextResponse.json(
      { error: "Time has expired; attempt was auto-submitted", timedOut: true },
      { status: 409 }
    );
  }

  const body = await request.json();
  const parsed = saveAnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid answer payload" },
      { status: 400 }
    );
  }

  const question = attempt.quiz.questions.find(
    (q) => q.id === parsed.data.questionId
  );
  if (!question) {
    return NextResponse.json(
      { error: "Question does not belong to this quiz" },
      { status: 400 }
    );
  }

  const validOptionIds = new Set(question.options.map((o) => o.id));
  const sanitizedOptionIds = Array.from(
    new Set(parsed.data.selectedOptionIds)
  ).filter((id) => validOptionIds.has(id));
  const textAnswer = parsed.data.textAnswer ?? null;

  await prisma.submittedAnswer.upsert({
    where: {
      attemptId_questionId: {
        attemptId,
        questionId: question.id,
      },
    },
    update: {
      selectedOptionIds: sanitizedOptionIds,
      textAnswer,
      answeredAt: new Date(),
    },
    create: {
      attemptId,
      questionId: question.id,
      selectedOptionIds: sanitizedOptionIds,
      textAnswer,
    },
  });

  return NextResponse.json({ saved: true });
}
