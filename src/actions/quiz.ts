"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateSlug } from "@/lib/quiz-engine";
import {
  questionInputSchema,
  saveQuizPayloadSchema,
} from "@/lib/validations";
import type { ActionResult } from "@/actions/auth";

export async function createQuizAction(input?: {
  title?: string;
  description?: string;
}): Promise<ActionResult<{ quizId: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Authentication required" };
  }

  const title = input?.title?.trim() || "Untitled Quiz";
  const slug = generateSlug(title);

  const quiz = await prisma.quiz.create({
    data: {
      title,
      description: input?.description?.trim() || null,
      slug,
      ownerId: user.id,
      status: "DRAFT",
      visibility: "PUBLIC",
      questions: {
        create: [
          {
            type: "MULTIPLE_CHOICE",
            prompt: "Sample question: What is 2 + 2?",
            points: 1,
            order: 0,
            options: {
              create: [
                { text: "3", isCorrect: false, order: 0 },
                { text: "4", isCorrect: true, order: 1 },
                { text: "5", isCorrect: false, order: 2 },
              ],
            },
          },
        ],
      },
    },
    select: { id: true },
  });

  revalidatePath("/dashboard");
  return { success: true, data: { quizId: quiz.id } };
}

export async function saveQuizAction(
  quizId: string,
  input: unknown
): Promise<ActionResult<{ quizId: string; slug: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Authentication required" };
  }

  const existing = await prisma.quiz.findUnique({
    where: { id: quizId },
    select: { id: true, ownerId: true, slug: true },
  });

  if (!existing) {
    return { success: false, error: "Quiz not found" };
  }

  if (existing.ownerId !== user.id) {
    return { success: false, error: "Forbidden: you do not own this quiz" };
  }

  const parsed = saveQuizPayloadSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue?.message ?? "Invalid quiz data",
    };
  }

  const data = parsed.data;

  if (data.status === "PUBLISHED" && data.questions && data.questions.length === 0) {
    return {
      success: false,
      error: "Add at least one question before publishing a quiz",
    };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const quiz = await tx.quiz.update({
      where: { id: quizId },
      data: {
        title: data.title,
        description: data.description || null,
        coverImageUrl: data.coverImageUrl || null,
        visibility: data.visibility,
        status: data.status,
        timeLimitMinutes: data.timeLimitMinutes ?? null,
        shuffleQuestions: data.shuffleQuestions,
        shuffleOptions: data.shuffleOptions,
        passingScore: data.passingScore,
        maxAttempts: data.maxAttempts ?? null,
        allowBackNavigation: data.allowBackNavigation,
        showExplanations: data.showExplanations,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        endsAt: data.endsAt ? new Date(data.endsAt) : null,
      },
      select: { id: true, slug: true },
    });

    if (data.questions) {
      await tx.question.deleteMany({
        where: { quizId },
      });

      for (let qIdx = 0; qIdx < data.questions.length; qIdx++) {
        const q = data.questions[qIdx];
        await tx.question.create({
          data: {
            quizId,
            type: q.type,
            prompt: q.prompt,
            explanation: q.explanation || null,
            points: q.points,
            order: qIdx,
            options: {
              create: q.options.map((opt, oIdx) => ({
                text: opt.text,
                isCorrect: opt.isCorrect,
                order: oIdx,
              })),
            },
          },
        });
      }
    }

    return quiz;
  });

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/quizzes/${quizId}/edit`);
  revalidatePath(`/q/${updated.slug}`);

  return { success: true, data: { quizId: updated.id, slug: updated.slug } };
}

export async function toggleQuizPublishAction(
  quizId: string
): Promise<ActionResult<{ status: "DRAFT" | "PUBLISHED" | "ARCHIVED" }>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Authentication required" };
  }

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { _count: { select: { questions: true } } },
  });

  if (!quiz) {
    return { success: false, error: "Quiz not found" };
  }

  if (quiz.ownerId !== user.id) {
    return { success: false, error: "Forbidden" };
  }

  const nextStatus = quiz.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";

  if (nextStatus === "PUBLISHED" && quiz._count.questions === 0) {
    return {
      success: false,
      error: "Cannot publish a quiz with zero questions",
    };
  }

  const updated = await prisma.quiz.update({
    where: { id: quizId },
    data: { status: nextStatus },
    select: { status: true, slug: true },
  });

  revalidatePath("/dashboard");
  revalidatePath(`/q/${updated.slug}`);

  return { success: true, data: { status: updated.status } };
}

export async function duplicateQuizAction(
  quizId: string
): Promise<ActionResult<{ quizId: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Authentication required" };
  }

  const source = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: {
          options: { orderBy: { order: "asc" } },
        },
      },
    },
  });

  if (!source) {
    return { success: false, error: "Quiz not found" };
  }

  if (source.ownerId !== user.id) {
    return { success: false, error: "Forbidden" };
  }

  const newTitle = `${source.title} (Copy)`.slice(0, 160);

  const cloned = await prisma.quiz.create({
    data: {
      ownerId: user.id,
      slug: generateSlug(newTitle),
      title: newTitle,
      description: source.description,
      coverImageUrl: source.coverImageUrl,
      status: "DRAFT",
      visibility: source.visibility,
      timeLimitMinutes: source.timeLimitMinutes,
      shuffleQuestions: source.shuffleQuestions,
      shuffleOptions: source.shuffleOptions,
      passingScore: source.passingScore,
      maxAttempts: source.maxAttempts,
      allowBackNavigation: source.allowBackNavigation,
      showExplanations: source.showExplanations,
      startsAt: source.startsAt,
      endsAt: source.endsAt,
      questions: {
        create: source.questions.map((q) => ({
          type: q.type,
          prompt: q.prompt,
          explanation: q.explanation,
          points: q.points,
          order: q.order,
          options: {
            create: q.options.map((opt) => ({
              text: opt.text,
              isCorrect: opt.isCorrect,
              order: opt.order,
            })),
          },
        })),
      },
    },
    select: { id: true },
  });

  revalidatePath("/dashboard");
  return { success: true, data: { quizId: cloned.id } };
}

export async function deleteQuizAction(
  quizId: string
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Authentication required" };
  }

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    select: { ownerId: true },
  });

  if (!quiz) {
    return { success: false, error: "Quiz not found" };
  }

  if (quiz.ownerId !== user.id) {
    return { success: false, error: "Forbidden" };
  }

  await prisma.quiz.delete({
    where: { id: quizId },
  });

  revalidatePath("/dashboard");
  return { success: true, data: undefined };
}

export async function addQuestionDirectAction(
  quizId: string,
  input: unknown
): Promise<
  ActionResult<{
    id: string;
    type: "MULTIPLE_CHOICE" | "TRUE_FALSE" | "MULTIPLE_SELECT" | "SHORT_ANSWER";
    prompt: string;
    explanation: string | null;
    points: number;
    options: Array<{ id: string; text: string; isCorrect: boolean }>;
  }>
> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Authentication required" };
  }

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    select: { id: true, ownerId: true, slug: true },
  });

  if (!quiz) {
    return { success: false, error: "Quiz not found" };
  }

  if (quiz.ownerId !== user.id) {
    return { success: false, error: "Forbidden: you do not own this quiz" };
  }

  const parsed = questionInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid question data",
    };
  }

  const maxOrderAgg = await prisma.question.aggregate({
    where: { quizId },
    _max: { order: true },
  });
  const nextOrder = (maxOrderAgg._max.order ?? -1) + 1;

  const created = await prisma.question.create({
    data: {
      quizId,
      type: parsed.data.type,
      prompt: parsed.data.prompt,
      explanation: parsed.data.explanation || null,
      points: parsed.data.points,
      order: nextOrder,
      options: {
        create: parsed.data.options.map((opt, idx) => ({
          text: opt.text,
          isCorrect: opt.isCorrect,
          order: idx,
        })),
      },
    },
    include: {
      options: {
        orderBy: { order: "asc" },
        select: { id: true, text: true, isCorrect: true },
      },
    },
  });

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/quizzes/${quizId}/edit`);
  revalidatePath(`/q/${quiz.slug}`);

  return {
    success: true,
    data: {
      id: created.id,
      type: created.type,
      prompt: created.prompt,
      explanation: created.explanation,
      points: created.points,
      options: created.options,
    },
  };
}
