"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Plus,
  Save,
  Settings2,
  Trash2,
  ListChecks,
} from "lucide-react";
import { saveQuizAction } from "@/actions/quiz";
import { useLocale } from "@/components/LocaleProvider";

export type QuestionTypeValue =
  | "MULTIPLE_CHOICE"
  | "TRUE_FALSE"
  | "MULTIPLE_SELECT"
  | "SHORT_ANSWER";

export interface EditorOption {
  id?: string;
  text: string;
  isCorrect: boolean;
}

export interface EditorQuestion {
  id?: string;
  type: QuestionTypeValue;
  prompt: string;
  explanation: string;
  points: number;
  options: EditorOption[];
}

export interface EditorQuizData {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverImageUrl: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  visibility: "PUBLIC" | "PRIVATE";
  timeLimitMinutes: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  passingScore: number;
  maxAttempts: number | null;
  allowBackNavigation: boolean;
  showExplanations: boolean;
  startsAt: string;
  endsAt: string;
  questions: EditorQuestion[];
}

function toLocalDatetimeInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function QuizEditor({ initialQuiz }: { initialQuiz: EditorQuizData }) {
  const { t } = useLocale();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"questions" | "settings">(
    "questions"
  );
  const [quiz, setQuiz] = useState<EditorQuizData>(() => ({
    ...initialQuiz,
    startsAt: toLocalDatetimeInput(initialQuiz.startsAt),
    endsAt: toLocalDatetimeInput(initialQuiz.endsAt),
  }));

  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const addQuestion = (type: QuestionTypeValue) => {
    const newQuestion: EditorQuestion =
      type === "TRUE_FALSE"
        ? {
            type: "TRUE_FALSE",
            prompt: "",
            explanation: "",
            points: 1,
            options: [
              { text: "True", isCorrect: true },
              { text: "False", isCorrect: false },
            ],
          }
        : type === "SHORT_ANSWER"
        ? {
            type: "SHORT_ANSWER",
            prompt: "",
            explanation: "",
            points: 1,
            options: [],
          }
        : {
            type,
            prompt: "",
            explanation: "",
            points: 1,
            options: [
              { text: "Option 1", isCorrect: true },
              { text: "Option 2", isCorrect: false },
            ],
          };

    setQuiz((prev) => ({
      ...prev,
      questions: [...prev.questions, newQuestion],
    }));
  };

  const updateQuestion = (idx: number, patch: Partial<EditorQuestion>) => {
    setQuiz((prev) => {
      const next = [...prev.questions];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, questions: next };
    });
  };

  const changeQuestionType = (idx: number, nextType: QuestionTypeValue) => {
    setQuiz((prev) => {
      const next = [...prev.questions];
      const current = next[idx];
      if (nextType === "TRUE_FALSE") {
        next[idx] = {
          ...current,
          type: "TRUE_FALSE",
          options: [
            { text: "True", isCorrect: true },
            { text: "False", isCorrect: false },
          ],
        };
      } else if (nextType === "SHORT_ANSWER") {
        next[idx] = {
          ...current,
          type: "SHORT_ANSWER",
          options: [],
        };
      } else if (nextType === "MULTIPLE_CHOICE") {
        const baseOpts =
          current.options.length >= 2
            ? current.options
            : [
                { text: "Option 1", isCorrect: true },
                { text: "Option 2", isCorrect: false },
              ];
        const firstCorrectIdx = Math.max(
          0,
          baseOpts.findIndex((o) => o.isCorrect)
        );
        next[idx] = {
          ...current,
          type: "MULTIPLE_CHOICE",
          options: baseOpts.map((o, i) => ({
            ...o,
            isCorrect: i === firstCorrectIdx,
          })),
        };
      } else {
        const baseOpts =
          current.options.length >= 2
            ? current.options
            : [
                { text: "Option 1", isCorrect: true },
                { text: "Option 2", isCorrect: false },
              ];
        next[idx] = {
          ...current,
          type: "MULTIPLE_SELECT",
          options: baseOpts,
        };
      }
      return { ...prev, questions: next };
    });
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= quiz.questions.length) return;
    setQuiz((prev) => {
      const next = [...prev.questions];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, questions: next };
    });
  };

  const removeQuestion = (idx: number) => {
    setQuiz((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== idx),
    }));
  };

  const addOption = (qIdx: number, isShortAnswer = false) => {
    setQuiz((prev) => {
      const next = [...prev.questions];
      const q = next[qIdx];
      next[qIdx] = {
        ...q,
        options: [
          ...q.options,
          {
            text: isShortAnswer ? "" : `Option ${q.options.length + 1}`,
            isCorrect: isShortAnswer,
          },
        ],
      };
      return { ...prev, questions: next };
    });
  };

  const updateOptionText = (qIdx: number, oIdx: number, text: string) => {
    setQuiz((prev) => {
      const next = [...prev.questions];
      const opts = [...next[qIdx].options];
      opts[oIdx] = { ...opts[oIdx], text };
      next[qIdx] = { ...next[qIdx], options: opts };
      return { ...prev, questions: next };
    });
  };

  const toggleOptionCorrect = (qIdx: number, oIdx: number) => {
    setQuiz((prev) => {
      const next = [...prev.questions];
      const q = next[qIdx];
      if (q.type === "MULTIPLE_SELECT") {
        const opts = q.options.map((o, i) =>
          i === oIdx ? { ...o, isCorrect: !o.isCorrect } : o
        );
        next[qIdx] = { ...q, options: opts };
      } else {
        const opts = q.options.map((o, i) => ({
          ...o,
          isCorrect: i === oIdx,
        }));
        next[qIdx] = { ...q, options: opts };
      }
      return { ...prev, questions: next };
    });
  };

  const removeOption = (qIdx: number, oIdx: number) => {
    setQuiz((prev) => {
      const next = [...prev.questions];
      const q = next[qIdx];
      if (q.type !== "SHORT_ANSWER" && q.options.length <= 2) return prev;
      next[qIdx] = {
        ...q,
        options: q.options.filter((_, i) => i !== oIdx),
      };
      return { ...prev, questions: next };
    });
  };

  const handleSave = async (overrideStatus?: "DRAFT" | "PUBLISHED") => {
    setSaving(true);
    setFeedback(null);

    const statusToSave = overrideStatus ?? quiz.status;

    const payload = {
      title: quiz.title,
      description: quiz.description || null,
      coverImageUrl: quiz.coverImageUrl || null,
      status: statusToSave,
      visibility: quiz.visibility,
      timeLimitMinutes: quiz.timeLimitMinutes || null,
      shuffleQuestions: quiz.shuffleQuestions,
      shuffleOptions: quiz.shuffleOptions,
      passingScore: quiz.passingScore,
      maxAttempts: quiz.maxAttempts || null,
      allowBackNavigation: quiz.allowBackNavigation,
      showExplanations: quiz.showExplanations,
      startsAt: quiz.startsAt ? new Date(quiz.startsAt).toISOString() : null,
      endsAt: quiz.endsAt ? new Date(quiz.endsAt).toISOString() : null,
      questions: quiz.questions.map((q) => ({
        type: q.type,
        prompt: q.prompt,
        explanation: q.explanation || null,
        points: Number(q.points) || 1,
        options:
          q.type === "SHORT_ANSWER"
            ? q.options
                .filter((o) => o.text.trim().length > 0)
                .map((o) => ({ text: o.text.trim(), isCorrect: true }))
            : q.options.map((o) => ({
                text: o.text,
                isCorrect: o.isCorrect,
              })),
      })),
    };

    const res = await saveQuizAction(quiz.id, payload);
    setSaving(false);

    if (!res.success) {
      setFeedback({ type: "error", message: res.error });
      return;
    }

    setQuiz((prev) => ({
      ...prev,
      status: statusToSave,
      slug: res.data.slug,
    }));
    setFeedback({
      type: "success",
      message:
        overrideStatus === "PUBLISHED"
          ? t.editor.publishedMsg
          : t.editor.savedMsg,
    });
    router.refresh();
  };

  const copyShareUrl = async () => {
    const url = `${window.location.origin}/q/${quiz.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({ type: "success", message: url });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="sticky top-16 z-20 rounded-2xl border border-border bg-surface/95 backdrop-blur-md p-4 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-surface-muted transition-colors"
            aria-label={t.nav.dashboard}
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-foreground truncate">
                {quiz.title || t.editor.untitled}
              </h1>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  quiz.status === "PUBLISHED"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                {quiz.status === "PUBLISHED"
                  ? t.dashboard.statusPublished
                  : t.dashboard.statusDraft}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {quiz.questions.length} {t.editor.questionsTab} ·{" "}
              {quiz.questions.reduce(
                (acc, q) => acc + (Number(q.points) || 0),
                0
              )}{" "}
              {t.editor.totalPoints}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyShareUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-muted transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span>{t.editor.copiedLink}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{t.editor.copyLink}</span>
              </>
            )}
          </button>

          <Link
            href={`/q/${quiz.slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-muted transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{t.editor.preview}</span>
          </Link>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-surface-muted transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? t.editor.saving : t.editor.save}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              handleSave(quiz.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED")
            }
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50 ${
              quiz.status === "PUBLISHED"
                ? "bg-slate-600 hover:bg-slate-700"
                : "bg-brand hover:bg-brand-hover"
            }`}
          >
            {quiz.status === "PUBLISHED"
              ? t.editor.unpublish
              : t.editor.publishSave}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab("questions")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === "questions"
              ? "border-brand text-brand"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <ListChecks className="h-4 w-4" />
          <span>
            {t.editor.questionsTab} ({quiz.questions.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === "settings"
              ? "border-brand text-brand"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Settings2 className="h-4 w-4" />
          <span>{t.editor.settingsTab}</span>
        </button>
      </div>

      {activeTab === "questions" ? (
        <div className="space-y-6">
          {/* Quick Title & Description Card */}
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm space-y-4">
            <div>
              <label
                htmlFor="quiz-title"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                {t.editor.quizTitle}
              </label>
              <input
                id="quiz-title"
                type="text"
                required
                value={quiz.title}
                onChange={(e) =>
                  setQuiz((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder={t.editor.quizTitlePlaceholder}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base font-semibold text-foreground focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="quiz-desc"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                {t.editor.description}
              </label>
              <textarea
                id="quiz-desc"
                rows={2}
                value={quiz.description}
                onChange={(e) =>
                  setQuiz((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder={t.editor.descriptionPlaceholder}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          {/* Question Cards */}
          <div className="space-y-5">
            {quiz.questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="rounded-2xl border border-border bg-surface p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-soft text-xs font-bold text-brand">
                      {qIdx + 1}
                    </span>
                    <select
                      aria-label={`Question ${qIdx + 1} type`}
                      value={q.type}
                      onChange={(e) =>
                        changeQuestionType(
                          qIdx,
                          e.target.value as QuestionTypeValue
                        )
                      }
                      className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground focus:border-brand focus:outline-none"
                    >
                      <option value="MULTIPLE_CHOICE">{t.editor.typeMc}</option>
                      <option value="TRUE_FALSE">{t.editor.typeTf}</option>
                      <option value="MULTIPLE_SELECT">{t.editor.typeMs}</option>
                      <option value="SHORT_ANSWER">{t.editor.typeSa}</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span>{t.editor.points}:</span>
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={q.points}
                        onChange={(e) =>
                          updateQuestion(qIdx, {
                            points: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-16 rounded-lg border border-border bg-background px-2 py-1 text-xs font-semibold text-foreground focus:border-brand focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => moveQuestion(qIdx, -1)}
                      disabled={qIdx === 0}
                      aria-label="Move up"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-surface-muted disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveQuestion(qIdx, 1)}
                      disabled={qIdx === quiz.questions.length - 1}
                      aria-label="Move down"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-surface-muted disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeQuestion(qIdx)}
                      aria-label="Delete question"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    {t.editor.promptLabel}
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={q.prompt}
                    onChange={(e) =>
                      updateQuestion(qIdx, { prompt: e.target.value })
                    }
                    placeholder={t.editor.promptPlaceholder}
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
                  />
                </div>

                {q.type === "SHORT_ANSWER" ? (
                  <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-4">
                    <span className="block text-xs font-medium text-muted-foreground">
                      {t.editor.shortAnswerHint}
                    </span>
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt.text}
                          onChange={(e) =>
                            updateOptionText(qIdx, oIdx, e.target.value)
                          }
                          placeholder={`${t.quiz.modelAnswer} ${oIdx + 1}`}
                          className="flex-1 rounded-xl border border-emerald-500/40 bg-background px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeOption(qIdx, oIdx)}
                          aria-label="Remove model answer"
                          className="p-1.5 text-muted-foreground hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addOption(qIdx, true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{t.editor.addModelAnswer}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">
                        {t.editor.optionsLabel} (
                        {q.type === "MULTIPLE_SELECT"
                          ? t.editor.optionsHintMulti
                          : t.editor.optionsHintSingle}
                        )
                      </span>
                    </div>
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2.5">
                        <input
                          type={
                            q.type === "MULTIPLE_SELECT" ? "checkbox" : "radio"
                          }
                          name={`q-${qIdx}-correct`}
                          checked={opt.isCorrect}
                          onChange={() => toggleOptionCorrect(qIdx, oIdx)}
                          aria-label={`Mark option ${oIdx + 1} as correct`}
                          className="h-4 w-4 shrink-0 cursor-pointer"
                        />
                        <input
                          type="text"
                          required
                          value={opt.text}
                          onChange={(e) =>
                            updateOptionText(qIdx, oIdx, e.target.value)
                          }
                          placeholder={`Option ${oIdx + 1}`}
                          className={`flex-1 rounded-xl border px-3 py-2 text-sm text-foreground focus:border-brand focus:outline-none ${
                            opt.isCorrect
                              ? "border-emerald-500/50 bg-emerald-500/5"
                              : "border-border bg-background"
                          }`}
                        />
                        {q.type !== "TRUE_FALSE" && q.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeOption(qIdx, oIdx)}
                            aria-label="Remove option"
                            className="p-1.5 text-muted-foreground hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}

                    {q.type !== "TRUE_FALSE" && q.options.length < 12 && (
                      <button
                        type="button"
                        onClick={() => addOption(qIdx, false)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline cursor-pointer pt-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t.editor.addOption}</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Explanation */}
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    {t.editor.explanationLabel}
                  </label>
                  <input
                    type="text"
                    value={q.explanation}
                    onChange={(e) =>
                      updateQuestion(qIdx, { explanation: e.target.value })
                    }
                    placeholder={t.editor.explanationPlaceholder}
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Add Question Toolbar */}
          <div className="rounded-2xl border border-dashed border-border bg-surface p-5 flex flex-wrap items-center justify-center gap-3">
            <span className="text-sm font-medium text-muted-foreground me-2">
              {t.editor.addQuestionLabel}
            </span>
            <button
              type="button"
              onClick={() => addQuestion("MULTIPLE_CHOICE")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-brand hover:text-brand transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.editor.typeMc}
            </button>
            <button
              type="button"
              onClick={() => addQuestion("TRUE_FALSE")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-brand hover:text-brand transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.editor.typeTf}
            </button>
            <button
              type="button"
              onClick={() => addQuestion("MULTIPLE_SELECT")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-brand hover:text-brand transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.editor.typeMs}
            </button>
            <button
              type="button"
              onClick={() => addQuestion("SHORT_ANSWER")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.editor.typeSa}
            </button>
          </div>
        </div>
      ) : (
        /* Settings Tab */
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-sm space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label
                htmlFor="setting-visibility"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                {t.editor.visibility}
              </label>
              <select
                id="setting-visibility"
                value={quiz.visibility}
                onChange={(e) =>
                  setQuiz((prev) => ({
                    ...prev,
                    visibility: e.target.value as "PUBLIC" | "PRIVATE",
                  }))
                }
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
              >
                <option value="PUBLIC">{t.editor.visPublicDesc}</option>
                <option value="PRIVATE">{t.editor.visPrivateDesc}</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="setting-cover"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                {t.editor.coverUrl}
              </label>
              <input
                id="setting-cover"
                type="url"
                value={quiz.coverImageUrl}
                onChange={(e) =>
                  setQuiz((prev) => ({
                    ...prev,
                    coverImageUrl: e.target.value,
                  }))
                }
                placeholder="https://example.com/cover.jpg"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="setting-time"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                {t.editor.timeLimit}
              </label>
              <input
                id="setting-time"
                type="number"
                min={1}
                max={600}
                value={quiz.timeLimitMinutes ?? ""}
                onChange={(e) =>
                  setQuiz((prev) => ({
                    ...prev,
                    timeLimitMinutes: e.target.value
                      ? Number(e.target.value)
                      : null,
                  }))
                }
                placeholder={t.editor.unlimited}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="setting-passing"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                {t.editor.passingScore}
              </label>
              <input
                id="setting-passing"
                type="number"
                min={0}
                max={100}
                value={quiz.passingScore}
                onChange={(e) =>
                  setQuiz((prev) => ({
                    ...prev,
                    passingScore: Math.min(
                      100,
                      Math.max(0, Number(e.target.value) || 0)
                    ),
                  }))
                }
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="setting-attempts"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                {t.editor.maxAttempts}
              </label>
              <input
                id="setting-attempts"
                type="number"
                min={1}
                max={100}
                value={quiz.maxAttempts ?? ""}
                onChange={(e) =>
                  setQuiz((prev) => ({
                    ...prev,
                    maxAttempts: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                placeholder={t.editor.unlimited}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="setting-start"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  {t.editor.startsAt}
                </label>
                <input
                  id="setting-start"
                  type="datetime-local"
                  value={quiz.startsAt}
                  onChange={(e) =>
                    setQuiz((prev) => ({ ...prev, startsAt: e.target.value }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs text-foreground focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="setting-end"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  {t.editor.endsAt}
                </label>
                <input
                  id="setting-end"
                  type="datetime-local"
                  value={quiz.endsAt}
                  onChange={(e) =>
                    setQuiz((prev) => ({ ...prev, endsAt: e.target.value }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs text-foreground focus:border-brand focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-6 grid gap-4 sm:grid-cols-2">
            {[
              {
                key: "shuffleQuestions" as const,
                label: t.editor.shuffleQuestions,
                desc: t.editor.shuffleQuestionsDesc,
              },
              {
                key: "shuffleOptions" as const,
                label: t.editor.shuffleOptions,
                desc: t.editor.shuffleOptionsDesc,
              },
              {
                key: "allowBackNavigation" as const,
                label: t.editor.allowBack,
                desc: t.editor.allowBackDesc,
              },
              {
                key: "showExplanations" as const,
                label: t.editor.showExplanations,
                desc: t.editor.showExplanationsDesc,
              },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex items-start gap-3 rounded-xl border border-border bg-background p-4 cursor-pointer hover:border-brand/40 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={quiz[toggle.key]}
                  onChange={(e) =>
                    setQuiz((prev) => ({
                      ...prev,
                      [toggle.key]: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 shrink-0"
                />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {toggle.label}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {toggle.desc}
                  </p>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
