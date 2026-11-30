import { describe, it, expect } from "vitest";
import {
  gradeQuestion,
  gradeAttempt,
  checkQuizAvailability,
  generateSlug,
  shuffleArray,
  type GradableQuestion,
} from "@/lib/quiz-engine";
import { questionInputSchema, quizSettingsSchema } from "@/lib/validations";

describe("Quiz Engine - Grading", () => {
  const mcQuestion: GradableQuestion = {
    id: "q1",
    type: "MULTIPLE_CHOICE",
    points: 2,
    options: [
      { id: "o1", isCorrect: false },
      { id: "o2", isCorrect: true },
      { id: "o3", isCorrect: false },
    ],
  };

  const tfQuestion: GradableQuestion = {
    id: "q2",
    type: "TRUE_FALSE",
    points: 1,
    options: [
      { id: "tf1", isCorrect: true },
      { id: "tf2", isCorrect: false },
    ],
  };

  const msQuestion: GradableQuestion = {
    id: "q3",
    type: "MULTIPLE_SELECT",
    points: 3,
    options: [
      { id: "ms1", isCorrect: true },
      { id: "ms2", isCorrect: false },
      { id: "ms3", isCorrect: true },
      { id: "ms4", isCorrect: false },
    ],
  };

  it("grades MULTIPLE_CHOICE accurately", () => {
    expect(gradeQuestion(mcQuestion, ["o2"])).toEqual({
      questionId: "q1",
      isCorrect: true,
      pointsEarned: 2,
      maxPoints: 2,
    });
    expect(gradeQuestion(mcQuestion, ["o1"])).toEqual({
      questionId: "q1",
      isCorrect: false,
      pointsEarned: 0,
      maxPoints: 2,
    });
    expect(gradeQuestion(mcQuestion, ["o2", "o1"])).toEqual({
      questionId: "q1",
      isCorrect: false,
      pointsEarned: 0,
      maxPoints: 2,
    });
  });

  it("grades TRUE_FALSE accurately", () => {
    expect(gradeQuestion(tfQuestion, ["tf1"]).isCorrect).toBe(true);
    expect(gradeQuestion(tfQuestion, ["tf2"]).isCorrect).toBe(false);
    expect(gradeQuestion(tfQuestion, []).isCorrect).toBe(false);
  });

  it("grades MULTIPLE_SELECT strictly (exact match required)", () => {
    expect(gradeQuestion(msQuestion, ["ms1", "ms3"])).toEqual({
      questionId: "q3",
      isCorrect: true,
      pointsEarned: 3,
      maxPoints: 3,
    });
    // Partial selection is incorrect
    expect(gradeQuestion(msQuestion, ["ms1"]).isCorrect).toBe(false);
    // Extra wrong option is incorrect
    expect(gradeQuestion(msQuestion, ["ms1", "ms2", "ms3"]).isCorrect).toBe(false);
    // Duplicate valid IDs should not fool the grader
    expect(gradeQuestion(msQuestion, ["ms1", "ms1"]).isCorrect).toBe(false);
  });

  it("computes total score, percentage, and pass/fail for an attempt", () => {
    const summary = gradeAttempt(
      [mcQuestion, tfQuestion, msQuestion],
      [
        { questionId: "q1", selectedOptionIds: ["o2"] }, // 2 pts
        { questionId: "q2", selectedOptionIds: ["tf2"] }, // 0 pts
        { questionId: "q3", selectedOptionIds: ["ms1", "ms3"] }, // 3 pts
      ],
      70
    );

    expect(summary.score).toBe(5);
    expect(summary.maxScore).toBe(6);
    expect(summary.percentage).toBe(83.33);
    expect(summary.passed).toBe(true);

    const failed = gradeAttempt(
      [mcQuestion, tfQuestion, msQuestion],
      [{ questionId: "q2", selectedOptionIds: ["tf1"] }],
      70
    );
    expect(failed.score).toBe(1);
    expect(failed.percentage).toBe(16.67);
    expect(failed.passed).toBe(false);
  });

  it("grades SHORT_ANSWER (direct written questions) with model answers or open-ended", () => {
    const modelShort: GradableQuestion = {
      id: "q4",
      type: "SHORT_ANSWER",
      points: 4,
      options: [{ id: "sa1", text: "HyperText Transfer Protocol", isCorrect: true }],
    };

    expect(
      gradeQuestion(modelShort, [], "  hypertext transfer protocol ")
    ).toEqual({
      questionId: "q4",
      isCorrect: true,
      pointsEarned: 4,
      maxPoints: 4,
    });
    expect(gradeQuestion(modelShort, [], "FTP").isCorrect).toBe(false);

    const openEnded: GradableQuestion = {
      id: "q5",
      type: "SHORT_ANSWER",
      points: 2,
      options: [],
    };
    expect(gradeQuestion(openEnded, [], "Because it scales well").isCorrect).toBe(
      true
    );
    expect(gradeQuestion(openEnded, [], "   ").isCorrect).toBe(false);
  });
});

describe("Quiz Engine - Availability & Access Control", () => {
  const baseQuiz = {
    status: "PUBLISHED" as const,
    visibility: "PUBLIC" as const,
    startsAt: null,
    endsAt: null,
    maxAttempts: 2,
    ownerId: "owner-1",
  };

  it("blocks unpublished quizzes for non-owners, allows owner preview", () => {
    const draft = { ...baseQuiz, status: "DRAFT" as const };
    expect(
      checkQuizAvailability(draft, { userId: "user-2", completedOrActiveAttemptsCount: 0 })
    ).toMatchObject({ allowed: false, reason: "NOT_PUBLISHED" });

    expect(
      checkQuizAvailability(draft, { userId: "owner-1", completedOrActiveAttemptsCount: 0 })
    ).toEqual({ allowed: true });
  });

  it("blocks unauthenticated users on PRIVATE quizzes", () => {
    const priv = { ...baseQuiz, visibility: "PRIVATE" as const };
    expect(
      checkQuizAvailability(priv, { userId: null, completedOrActiveAttemptsCount: 0 })
    ).toMatchObject({ allowed: false, reason: "PRIVATE_AUTH_REQUIRED" });

    expect(
      checkQuizAvailability(priv, { userId: "user-2", completedOrActiveAttemptsCount: 0 })
    ).toEqual({ allowed: true });
  });

  it("enforces start and end windows", () => {
    const now = new Date("2026-06-15T12:00:00Z");
    const futureQuiz = {
      ...baseQuiz,
      startsAt: new Date("2026-06-16T12:00:00Z"),
    };
    expect(
      checkQuizAvailability(futureQuiz, {
        userId: "user-2",
        completedOrActiveAttemptsCount: 0,
        now,
      })
    ).toMatchObject({ allowed: false, reason: "NOT_STARTED" });

    const endedQuiz = {
      ...baseQuiz,
      endsAt: new Date("2026-06-14T12:00:00Z"),
    };
    expect(
      checkQuizAvailability(endedQuiz, {
        userId: "user-2",
        completedOrActiveAttemptsCount: 0,
        now,
      })
    ).toMatchObject({ allowed: false, reason: "ENDED" });
  });

  it("enforces maxAttempts limit", () => {
    expect(
      checkQuizAvailability(baseQuiz, {
        userId: "user-2",
        completedOrActiveAttemptsCount: 2,
      })
    ).toMatchObject({ allowed: false, reason: "MAX_ATTEMPTS_REACHED" });

    expect(
      checkQuizAvailability(baseQuiz, {
        userId: "user-2",
        completedOrActiveAttemptsCount: 1,
      })
    ).toEqual({ allowed: true });
  });

  it("generates URL-safe slugs and shuffles without mutating input", () => {
    const slug = generateSlug("TypeScript & Next.js Mastery!");
    expect(slug).toMatch(/^typescript-next-js-mastery-[a-f0-9]{6}$/);

    const arr = [1, 2, 3, 4, 5];
    const shuffled = shuffleArray(arr);
    expect(arr).toEqual([1, 2, 3, 4, 5]);
    expect(shuffled).toHaveLength(5);
    expect(shuffled.sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("Validation Schemas", () => {
  it("validates question rules per type", () => {
    const validMc = questionInputSchema.safeParse({
      type: "MULTIPLE_CHOICE",
      prompt: "What is 2+2?",
      points: 2,
      options: [
        { text: "3", isCorrect: false },
        { text: "4", isCorrect: true },
      ],
    });
    expect(validMc.success).toBe(true);

    const invalidMcTwoCorrect = questionInputSchema.safeParse({
      type: "MULTIPLE_CHOICE",
      prompt: "Pick one",
      points: 1,
      options: [
        { text: "A", isCorrect: true },
        { text: "B", isCorrect: true },
      ],
    });
    expect(invalidMcTwoCorrect.success).toBe(false);

    const validMs = questionInputSchema.safeParse({
      type: "MULTIPLE_SELECT",
      prompt: "Pick primes",
      points: 3,
      options: [
        { text: "2", isCorrect: true },
        { text: "3", isCorrect: true },
        { text: "4", isCorrect: false },
      ],
    });
    expect(validMs.success).toBe(true);
  });

  it("rejects quiz where endsAt <= startsAt", () => {
    const res = quizSettingsSchema.safeParse({
      title: "Sample Quiz",
      startsAt: "2026-06-15T12:00:00Z",
      endsAt: "2026-06-15T11:00:00Z",
    });
    expect(res.success).toBe(false);
  });
});
