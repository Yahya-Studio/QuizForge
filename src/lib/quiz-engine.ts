import crypto from "crypto";

export interface GradableOption {
  id: string;
  text?: string;
  isCorrect: boolean;
}

export interface GradableQuestion {
  id: string;
  type: "MULTIPLE_CHOICE" | "TRUE_FALSE" | "MULTIPLE_SELECT" | "SHORT_ANSWER";
  points: number;
  options: GradableOption[];
}

export interface SubmittedAnswerInput {
  questionId: string;
  selectedOptionIds: string[];
  textAnswer?: string | null;
}

export interface QuestionGradeResult {
  questionId: string;
  isCorrect: boolean;
  pointsEarned: number;
  maxPoints: number;
}

export interface AttemptGradeSummary {
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  questionResults: QuestionGradeResult[];
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

  const suffix = crypto.randomBytes(3).toString("hex");
  return base ? `${base}-${suffix}` : `quiz-${suffix}`;
}

export function gradeQuestion(
  question: GradableQuestion,
  selectedOptionIds: string[],
  textAnswer?: string | null
): QuestionGradeResult {
  const validOptionIds = new Set(question.options.map((o) => o.id));
  const uniqueSelected = Array.from(new Set(selectedOptionIds)).filter((id) =>
    validOptionIds.has(id)
  );
  const correctIds = question.options.filter((o) => o.isCorrect).map((o) => o.id);

  let isCorrect = false;

  if (question.type === "MULTIPLE_CHOICE" || question.type === "TRUE_FALSE") {
    isCorrect =
      uniqueSelected.length === 1 &&
      correctIds.length === 1 &&
      uniqueSelected[0] === correctIds[0];
  } else if (question.type === "MULTIPLE_SELECT") {
    const correctSet = new Set(correctIds);
    isCorrect =
      correctSet.size > 0 &&
      uniqueSelected.length === correctSet.size &&
      uniqueSelected.every((id) => correctSet.has(id));
  } else if (question.type === "SHORT_ANSWER") {
    const normalizedInput = (textAnswer ?? "").trim().toLowerCase();
    const acceptedAnswers = question.options
      .filter((o) => o.isCorrect && o.text)
      .map((o) => o.text!.trim().toLowerCase());

    if (acceptedAnswers.length > 0) {
      isCorrect = acceptedAnswers.includes(normalizedInput);
    } else {
      isCorrect = normalizedInput.length > 0;
    }
  }

  return {
    questionId: question.id,
    isCorrect,
    pointsEarned: isCorrect ? question.points : 0,
    maxPoints: question.points,
  };
}

export function gradeAttempt(
  questions: GradableQuestion[],
  submittedAnswers: SubmittedAnswerInput[],
  passingScore: number
): AttemptGradeSummary {
  const answerMap = new Map<
    string,
    { selectedOptionIds: string[]; textAnswer?: string | null }
  >();
  for (const ans of submittedAnswers) {
    answerMap.set(ans.questionId, {
      selectedOptionIds: ans.selectedOptionIds,
      textAnswer: ans.textAnswer,
    });
  }

  let score = 0;
  let maxScore = 0;
  const questionResults: QuestionGradeResult[] = [];

  for (const q of questions) {
    const ans = answerMap.get(q.id);
    const result = gradeQuestion(
      q,
      ans?.selectedOptionIds ?? [],
      ans?.textAnswer
    );
    score += result.pointsEarned;
    maxScore += result.maxPoints;
    questionResults.push(result);
  }

  const percentage =
    maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;
  const passed = percentage >= passingScore;

  return {
    score,
    maxScore,
    percentage,
    passed,
    questionResults,
  };
}

export interface QuizAvailabilityInput {
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  visibility: "PUBLIC" | "PRIVATE";
  startsAt: Date | null;
  endsAt: Date | null;
  maxAttempts: number | null;
  ownerId: string;
}

export type AvailabilityCheckResult =
  | { allowed: true }
  | {
      allowed: false;
      reason:
        | "NOT_PUBLISHED"
        | "PRIVATE_AUTH_REQUIRED"
        | "NOT_STARTED"
        | "ENDED"
        | "MAX_ATTEMPTS_REACHED";
      message: string;
    };

export function checkQuizAvailability(
  quiz: QuizAvailabilityInput,
  options: {
    userId: string | null;
    completedOrActiveAttemptsCount: number;
    now?: Date;
  }
): AvailabilityCheckResult {
  const now = options.now ?? new Date();
  const isOwner = options.userId !== null && options.userId === quiz.ownerId;

  if (quiz.status !== "PUBLISHED" && !isOwner) {
    return {
      allowed: false,
      reason: "NOT_PUBLISHED",
      message: "This quiz is not currently published.",
    };
  }

  if (quiz.visibility === "PRIVATE" && !options.userId) {
    return {
      allowed: false,
      reason: "PRIVATE_AUTH_REQUIRED",
      message: "You must sign in to access this private quiz.",
    };
  }

  if (!isOwner && quiz.startsAt && now < quiz.startsAt) {
    return {
      allowed: false,
      reason: "NOT_STARTED",
      message: `This quiz opens on ${quiz.startsAt.toLocaleString()}.`,
    };
  }

  if (!isOwner && quiz.endsAt && now > quiz.endsAt) {
    return {
      allowed: false,
      reason: "ENDED",
      message: "This quiz has already closed.",
    };
  }

  if (
    quiz.maxAttempts !== null &&
    options.completedOrActiveAttemptsCount >= quiz.maxAttempts
  ) {
    return {
      allowed: false,
      reason: "MAX_ATTEMPTS_REACHED",
      message: `Maximum number of attempts (${quiz.maxAttempts}) reached.`,
    };
  }

  return { allowed: true };
}
