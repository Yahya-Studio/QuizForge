import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { QuizEditor, type EditorQuizData } from "@/components/QuizEditor";

export default async function EditQuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?callbackUrl=/dashboard/quizzes/${id}/edit`);
  }

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: {
          options: { orderBy: { order: "asc" } },
        },
      },
    },
  });

  if (!quiz || quiz.ownerId !== user.id) {
    notFound();
  }

  const initialQuiz: EditorQuizData = {
    id: quiz.id,
    slug: quiz.slug,
    title: quiz.title,
    description: quiz.description ?? "",
    coverImageUrl: quiz.coverImageUrl ?? "",
    status: quiz.status,
    visibility: quiz.visibility,
    timeLimitMinutes: quiz.timeLimitMinutes,
    shuffleQuestions: quiz.shuffleQuestions,
    shuffleOptions: quiz.shuffleOptions,
    passingScore: quiz.passingScore,
    maxAttempts: quiz.maxAttempts,
    allowBackNavigation: quiz.allowBackNavigation,
    showExplanations: quiz.showExplanations,
    startsAt: quiz.startsAt ? quiz.startsAt.toISOString() : "",
    endsAt: quiz.endsAt ? quiz.endsAt.toISOString() : "",
    questions: quiz.questions.map((q) => ({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      explanation: q.explanation ?? "",
      points: q.points,
      options: q.options.map((o) => ({
        id: o.id,
        text: o.text,
        isCorrect: o.isCorrect,
      })),
    })),
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <QuizEditor initialQuiz={initialQuiz} />
      </main>
    </div>
  );
}
