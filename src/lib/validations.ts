import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter")
    .regex(/\d/, "Password must include at least one number"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  bio: z.string().trim().max(400).optional().nullable(),
});

export const answerOptionSchema = z.object({
  id: z.string().optional(),
  text: z.string().trim().min(1, "Option text cannot be empty").max(500),
  isCorrect: z.boolean(),
});

export const questionInputSchema = z
  .object({
    id: z.string().optional(),
    type: z.enum([
      "MULTIPLE_CHOICE",
      "TRUE_FALSE",
      "MULTIPLE_SELECT",
      "SHORT_ANSWER",
    ]),
    prompt: z.string().trim().min(1, "Question prompt is required").max(2000),
    explanation: z.string().trim().max(2000).optional().nullable(),
    points: z.coerce.number().int().min(1, "Points must be at least 1").max(1000).default(1),
    options: z.array(answerOptionSchema).max(12).default([]),
  })
  .superRefine((q, ctx) => {
    if (q.type === "SHORT_ANSWER") {
      return;
    }

    if (q.options.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least 2 options are required",
        path: ["options"],
      });
      return;
    }

    const correctCount = q.options.filter((o) => o.isCorrect).length;
    if (q.type === "MULTIPLE_CHOICE" && correctCount !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Multiple choice questions must have exactly 1 correct answer",
        path: ["options"],
      });
    }
    if (q.type === "TRUE_FALSE") {
      if (q.options.length !== 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "True / False questions must have exactly 2 options",
          path: ["options"],
        });
      }
      if (correctCount !== 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "True / False questions must have exactly 1 correct answer",
          path: ["options"],
        });
      }
    }
    if (q.type === "MULTIPLE_SELECT" && correctCount < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Multiple select questions must have at least 1 correct answer",
        path: ["options"],
      });
    }
  });

export const quizSettingsSchema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(160),
    description: z.string().trim().max(2000).optional().nullable(),
    coverImageUrl: z
      .string()
      .trim()
      .url("Cover image must be a valid URL")
      .optional()
      .nullable()
      .or(z.literal("")),
    visibility: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
    timeLimitMinutes: z.coerce.number().int().min(1).max(600).optional().nullable(),
    shuffleQuestions: z.boolean().default(false),
    shuffleOptions: z.boolean().default(false),
    passingScore: z.coerce.number().int().min(0).max(100).default(70),
    maxAttempts: z.coerce.number().int().min(1).max(100).optional().nullable(),
    allowBackNavigation: z.boolean().default(true),
    showExplanations: z.boolean().default(true),
    startsAt: z.string().datetime({ offset: true }).optional().nullable().or(z.literal("")),
    endsAt: z.string().datetime({ offset: true }).optional().nullable().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.startsAt && data.endsAt) {
      const start = new Date(data.startsAt);
      const end = new Date(data.endsAt);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end <= start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "End date must be after start date",
          path: ["endsAt"],
        });
      }
    }
  });

export const saveQuizPayloadSchema = quizSettingsSchema.extend({
  questions: z.array(questionInputSchema).max(200).optional(),
});

export const startAttemptSchema = z.object({
  participantName: z.string().trim().min(1, "Name is required").max(80).optional(),
  participantEmail: z.string().trim().email("Invalid email").max(120).optional().or(z.literal("")),
});

export const saveAnswerSchema = z.object({
  questionId: z.string().min(1),
  selectedOptionIds: z.array(z.string().min(1)).max(20).default([]),
  textAnswer: z.string().max(4000).optional().nullable(),
});
