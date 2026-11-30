import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkQuizAvailability, shuffleArray } from "@/lib/quiz-engine";
import { startAttemptSchema } from "@/lib/validations";
import { finalizeAttempt } from "@/lib/attempt-service";

const GUEST_COOKIE_NAME = "quizforge_guest_token";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  let guestToken = cookieStore.get(GUEST_COOKIE_NAME)?.value ?? null;

  if (!user && !guestToken) {
    guestToken = crypto.randomBytes(16).toString("hex");
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = startAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid participant info" },
      { status: 400 }
    );
  }

  const quiz = await prisma.quiz.findUnique({
    where: { slug },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: {
          options: { orderBy: { order: "asc" } },
        },
      },
    },
  });

  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }

  if (quiz.questions.length === 0) {
    return NextResponse.json(
      { error: "This quiz has no questions yet" },
      { status: 400 }
    );
  }

  const identityWhere = user
    ? { quizId: quiz.id, userId: user.id }
    : { quizId: quiz.id, guestToken: guestToken! };

  // Check for an existing IN_PROGRESS attempt first
  const activeAttempt = await prisma.quizAttempt.findFirst({
    where: {
      ...identityWhere,
      status: "IN_PROGRESS",
    },
    orderBy: { startedAt: "desc" },
  });

  if (activeAttempt) {
    const now = new Date();
    if (activeAttempt.expiresAt && now > activeAttempt.expiresAt) {
      await finalizeAttempt(activeAttempt.id, { forceTimeout: true });
    } else {
      const res = NextResponse.json({ attemptId: activeAttempt.id });
      if (!user && guestToken) {
        res.cookies.set(GUEST_COOKIE_NAME, guestToken, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 30,
        });
      }
      return res;
    }
  }

  const attemptsCount = await prisma.quizAttempt.count({
    where: identityWhere,
  });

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
      completedOrActiveAttemptsCount: attemptsCount,
    }
  );

  if (!availability.allowed) {
    const statusCode =
      availability.reason === "PRIVATE_AUTH_REQUIRED" ? 401 : 403;
    return NextResponse.json(
      { error: availability.message, reason: availability.reason },
      { status: statusCode }
    );
  }

  const orderedQuestions = quiz.shuffleQuestions
    ? shuffleArray(quiz.questions)
    : quiz.questions;

  const questionOrder = orderedQuestions.map((q) => q.id);
  const optionOrders: Record<string, string[]> = {};
  for (const q of orderedQuestions) {
    const opts = quiz.shuffleOptions ? shuffleArray(q.options) : q.options;
    optionOrders[q.id] = opts.map((o) => o.id);
  }

  const startedAt = new Date();
  const expiresAt = quiz.timeLimitMinutes
    ? new Date(startedAt.getTime() + quiz.timeLimitMinutes * 60 * 1000)
    : null;

  const attempt = await prisma.quizAttempt.create({
    data: {
      quizId: quiz.id,
      userId: user?.id ?? null,
      guestToken: user ? null : guestToken,
      participantName: user?.name ?? parsed.data.participantName ?? "Guest",
      participantEmail: user?.email ?? (parsed.data.participantEmail || null),
      status: "IN_PROGRESS",
      questionOrder,
      optionOrders,
      startedAt,
      expiresAt,
    },
    select: { id: true },
  });

  const response = NextResponse.json({ attemptId: attempt.id }, { status: 201 });
  if (!user && guestToken) {
    response.cookies.set(GUEST_COOKIE_NAME, guestToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}
