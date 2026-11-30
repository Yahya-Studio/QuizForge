"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Send,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useLocale } from "@/components/LocaleProvider";

export interface RunnerOption {
  id: string;
  text: string;
}

export interface RunnerQuestion {
  id: string;
  type: "MULTIPLE_CHOICE" | "TRUE_FALSE" | "MULTIPLE_SELECT" | "SHORT_ANSWER";
  prompt: string;
  points: number;
  options: RunnerOption[];
}

interface QuizRunnerProps {
  attemptId: string;
  quizSlug: string;
  quizTitle: string;
  allowBackNavigation: boolean;
  expiresAtIso: string | null;
  questions: RunnerQuestion[];
  initialAnswers: Record<string, string[]>;
  initialTextAnswers: Record<string, string>;
}

function formatSeconds(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(
      2,
      "0"
    )}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizRunner({
  attemptId,
  quizSlug,
  quizTitle,
  allowBackNavigation,
  expiresAtIso,
  questions,
  initialAnswers,
  initialTextAnswers,
}: QuizRunnerProps) {
  const { t } = useLocale();
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] =
    useState<Record<string, string[]>>(initialAnswers);
  const [textAnswers, setTextAnswers] =
    useState<Record<string, string>>(initialTextAnswers);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoSubmittedRef = useRef(false);
  const textSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [secondsLeft, setSecondsLeft] = useState<number | null>(() => {
    if (!expiresAtIso) return null;
    return Math.max(
      0,
      Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000)
    );
  });

  const submitQuiz = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to submit quiz");
        setSubmitting(false);
        return;
      }
      router.replace(`/q/${quizSlug}/result/${attemptId}`);
      router.refresh();
    } catch {
      setError("Network error while submitting. Please retry.");
      setSubmitting(false);
    }
  }, [attemptId, quizSlug, router, submitting]);

  useEffect(() => {
    if (!expiresAtIso) return;
    const expiryMs = new Date(expiresAtIso).getTime();

    const tick = () => {
      const remaining = Math.max(0, Math.floor((expiryMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        submitQuiz();
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAtIso, submitQuiz]);

  const currentQuestion = questions[currentIndex];
  const selectedForCurrent = answers[currentQuestion.id] ?? [];
  const currentText = textAnswers[currentQuestion.id] ?? "";

  const answeredCount = questions.filter((q) => {
    if (q.type === "SHORT_ANSWER") {
      return (textAnswers[q.id]?.trim().length ?? 0) > 0;
    }
    return (answers[q.id]?.length ?? 0) > 0;
  }).length;

  const progressPercent = Math.round(
    ((currentIndex + 1) / questions.length) * 100
  );

  const persistAnswer = async (
    questionId: string,
    optionIds: string[],
    textValue?: string
  ) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/attempts/${attemptId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          selectedOptionIds: optionIds,
          textAnswer: textValue ?? null,
        }),
      });
      if (res.status === 409) {
        const data = await res.json().catch(() => ({}));
        if (data.timedOut) {
          router.replace(`/q/${quizSlug}/result/${attemptId}`);
          return;
        }
      }
    } catch {
      // Keep local state; user can retry or submit
    } finally {
      setSaving(false);
    }
  };

  const handleSelectOption = (optionId: string) => {
    let nextSelected: string[];
    if (currentQuestion.type === "MULTIPLE_SELECT") {
      nextSelected = selectedForCurrent.includes(optionId)
        ? selectedForCurrent.filter((id) => id !== optionId)
        : [...selectedForCurrent, optionId];
    } else {
      nextSelected = [optionId];
    }

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: nextSelected,
    }));
    void persistAnswer(currentQuestion.id, nextSelected);
  };

  const handleTextChange = (val: string) => {
    const qId = currentQuestion.id;
    setTextAnswers((prev) => ({ ...prev, [qId]: val }));
    if (textSaveTimerRef.current) {
      clearTimeout(textSaveTimerRef.current);
    }
    textSaveTimerRef.current = setTimeout(() => {
      void persistAnswer(qId, [], val);
    }, 450);
  };

  const isLowTime = secondsLeft !== null && secondsLeft <= 60;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Distraction-free Header */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-foreground truncate">
              {quizTitle}
            </h1>
            <p className="text-xs text-muted-foreground">
              {t.quiz.questionOf} {currentIndex + 1} {t.quiz.of}{" "}
              {questions.length} · {answeredCount} {t.quiz.answered}
              {saving ? ` · ${t.quiz.saving}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {secondsLeft !== null && (
              <div
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-mono font-bold ${
                  isLowTime
                    ? "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 animate-pulse"
                    : "border-border bg-surface-muted text-foreground"
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{formatSeconds(secondsLeft)}</span>
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-brand-hover transition-colors cursor-pointer disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{t.quiz.submit}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 w-full bg-surface-muted">
          <div
            className="h-full bg-brand transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Question Card */}
          <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                {currentQuestion.type === "MULTIPLE_CHOICE"
                  ? t.editor.typeMc
                  : currentQuestion.type === "TRUE_FALSE"
                  ? t.editor.typeTf
                  : currentQuestion.type === "SHORT_ANSWER"
                  ? t.editor.typeSa
                  : t.editor.typeMs}
              </span>
              <span className="text-xs font-semibold text-muted-foreground">
                {currentQuestion.points} {t.editor.points}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-semibold text-foreground leading-snug">
              {currentQuestion.prompt}
            </h2>

            {currentQuestion.type === "SHORT_ANSWER" ? (
              <div className="mt-6">
                <textarea
                  rows={4}
                  value={currentText}
                  onChange={(e) => handleTextChange(e.target.value)}
                  onBlur={() =>
                    void persistAnswer(currentQuestion.id, [], currentText)
                  }
                  placeholder={t.quiz.writeAnswerPlaceholder}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-base text-foreground focus:border-brand focus:outline-none"
                />
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = selectedForCurrent.includes(opt.id);
                  const letter = String.fromCharCode(65 + idx);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectOption(opt.id)}
                      aria-pressed={isSelected}
                      className={`w-full flex items-center gap-4 rounded-2xl border p-4 text-start transition-all cursor-pointer ${
                        isSelected
                          ? "border-brand bg-brand-soft/60 ring-1 ring-brand"
                          : "border-border bg-background hover:border-brand/40 hover:bg-surface-muted/50"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                          isSelected
                            ? "bg-brand text-white"
                            : "bg-surface-muted text-muted-foreground"
                        }`}
                      >
                        {isSelected ? <Check className="h-4 w-4" /> : letter}
                      </span>
                      <span className="text-sm sm:text-base font-medium text-foreground">
                        {opt.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Question Navigator Pills */}
          {allowBackNavigation && questions.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 justify-center">
              {questions.map((q, idx) => {
                const isAnswered =
                  q.type === "SHORT_ANSWER"
                    ? (textAnswers[q.id]?.trim().length ?? 0) > 0
                    : (answers[q.id]?.length ?? 0) > 0;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`${t.quiz.questionOf} ${idx + 1}`}
                    className={`h-8 w-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-brand text-white"
                        : isAnswered
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                        : "border border-border bg-surface text-muted-foreground hover:bg-surface-muted"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between border-t border-border pt-5">
          {allowBackNavigation ? (
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground hover:bg-surface-muted transition-colors cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
              <span>{t.quiz.previous}</span>
            </button>
          ) : (
            <div />
          )}

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() =>
                setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors cursor-pointer"
            >
              <span>{t.quiz.next}</span>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{t.quiz.finishSubmit}</span>
            </button>
          )}
        </div>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        title={t.quiz.confirmSubmitTitle}
        description={`${answeredCount} / ${questions.length} ${t.quiz.answered}. ${t.quiz.confirmSubmitDesc}`}
        confirmLabel={t.quiz.confirmSubmitBtn}
        cancelLabel={t.dashboard.cancel}
        loading={submitting}
        onConfirm={submitQuiz}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
