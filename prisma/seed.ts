import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@quizforge.dev";
  let user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    const passwordHash = await bcrypt.hash("DemoPass123", 12);
    user = await prisma.user.create({
      data: {
        name: "Demo Creator",
        email,
        passwordHash,
        bio: "Sample educator account for QuizForge.",
      },
    });
  }

  const slug = "web-engineering-fundamentals";
  const existingQuiz = await prisma.quiz.findUnique({ where: { slug } });
  if (!existingQuiz) {
    await prisma.quiz.create({
      data: {
        ownerId: user.id,
        slug,
        title: "Web Engineering Fundamentals",
        description:
          "Test your knowledge of HTTP, TypeScript, and modern web security.",
        status: "PUBLISHED",
        visibility: "PUBLIC",
        timeLimitMinutes: 10,
        passingScore: 70,
        shuffleQuestions: false,
        shuffleOptions: true,
        allowBackNavigation: true,
        showExplanations: true,
        questions: {
          create: [
            {
              type: "MULTIPLE_CHOICE",
              prompt:
                "Which HTTP status code indicates that a resource was successfully created?",
              explanation:
                "201 Created indicates that the request succeeded and a new resource was created.",
              points: 2,
              order: 0,
              options: {
                create: [
                  { text: "200 OK", isCorrect: false, order: 0 },
                  { text: "201 Created", isCorrect: true, order: 1 },
                  { text: "204 No Content", isCorrect: false, order: 2 },
                  { text: "301 Moved Permanently", isCorrect: false, order: 3 },
                ],
              },
            },
            {
              type: "TRUE_FALSE",
              prompt:
                "In QuizForge, quiz grading is computed on the server rather than the client.",
              explanation:
                "Server-side grading prevents answer tampering and protects correct answers prior to submission.",
              points: 1,
              order: 1,
              options: {
                create: [
                  { text: "True", isCorrect: true, order: 0 },
                  { text: "False", isCorrect: false, order: 1 },
                ],
              },
            },
            {
              type: "MULTIPLE_SELECT",
              prompt:
                "Which of the following are valid Prisma relation actions?",
              explanation:
                "Cascade and SetNull are standard referential actions supported by Prisma.",
              points: 3,
              order: 2,
              options: {
                create: [
                  { text: "Cascade", isCorrect: true, order: 0 },
                  { text: "SetNull", isCorrect: true, order: 1 },
                  { text: "AutoMerge", isCorrect: false, order: 2 },
                ],
              },
            },
          ],
        },
      },
    });
  }

  console.log("Seed completed. Demo user:", email, "Password: DemoPass123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
