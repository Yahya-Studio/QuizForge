"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Files,
  Globe,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createQuizAction,
  deleteQuizAction,
  duplicateQuizAction,
  toggleQuizPublishAction,
} from "@/actions/quiz";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { dictionary, type Locale } from "@/lib/i18n";

export interface DashboardQuizItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  visibility: "PUBLIC" | "PRIVATE";
  timeLimitMinutes: number | null;
  passingScore: number;
  questionCount: number;
  attemptCount: number;
  updatedAt: string;
}

export function DashboardClient({
  quizzes,
  locale = "ar",
}: {
  quizzes: DashboardQuizItem[];
  locale?: Locale;
}) {
  const t = dictionary[locale].dashboard;
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DashboardQuizItem | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    setCreating(true);
    setError(null);
    const res = await createQuizAction();
    setCreating(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    router.push(`/dashboard/quizzes/${res.data.quizId}/edit`);
  };

  const handleTogglePublish = async (quiz: DashboardQuizItem) => {
    setBusyId(quiz.id);
    setError(null);
    const res = await toggleQuizPublishAction(quiz.id);
    setBusyId(null);
    if (!res.success) {
      setError(res.error);
      return;
    }
    router.refresh();
  };

  const handleDuplicate = async (quizId: string) => {
    setBusyId(quizId);
    setError(null);
    const res = await duplicateQuizAction(quizId);
    setBusyId(null);
    if (!res.success) {
      setError(res.error);
      return;
    }
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError(null);
    const res = await deleteQuizAction(deleteTarget.id);
    setBusyId(null);
    setDeleteTarget(null);
    if (!res.success) {
      setError(res.error);
      return;
    }
    router.refresh();
  };

  const handleCopyLink = async (quiz: DashboardQuizItem) => {
    const url = `${window.location.origin}/q/${quiz.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(quiz.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError(`Share URL: ${url}`);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">{t.yourQuizzes}</h2>
          <p className="text-sm text-muted-foreground">{t.yourQuizzesSub}</p>
        </div>
        <button
          type="button"
          onClick={handleCreate}
          disabled={creating}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors shadow-sm cursor-pointer disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          <span>{creating ? t.creating : t.createQuiz}</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </div>
      )}

      {quizzes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <h3 className="text-base font-semibold text-foreground">
            {t.noQuizzes}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.noQuizzesSub}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm hover:border-brand/40 transition-colors"
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        quiz.status === "PUBLISHED"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {quiz.status === "PUBLISHED"
                        ? t.statusPublished
                        : t.statusDraft}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      {quiz.visibility === "PUBLIC" ? (
                        <Globe className="h-3 w-3" />
                      ) : (
                        <Lock className="h-3 w-3" />
                      )}
                      {quiz.visibility === "PUBLIC" ? t.visPublic : t.visPrivate}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {quiz.questionCount}{" "}
                      {quiz.questionCount === 1 ? "question" : "questions"} ·{" "}
                      {quiz.attemptCount}{" "}
                      {quiz.attemptCount === 1 ? "attempt" : "attempts"}
                    </span>
                  </div>

                  <Link
                    href={`/dashboard/quizzes/${quiz.id}/edit`}
                    className="text-lg font-semibold text-foreground hover:text-brand transition-colors block truncate"
                  >
                    {quiz.title}
                  </Link>
                  {quiz.description && (
                    <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
                      {quiz.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(quiz)}
                    disabled={busyId === quiz.id}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      quiz.status === "PUBLISHED"
                        ? "border border-border bg-surface text-foreground hover:bg-surface-muted"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {quiz.status === "PUBLISHED" ? t.unpublish : t.publish}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyLink(quiz)}
                    title={t.share}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted transition-colors cursor-pointer"
                  >
                    {copiedId === quiz.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>{t.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{t.share}</span>
                      </>
                    )}
                  </button>

                  <Link
                    href={`/q/${quiz.slug}`}
                    title={t.view}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.view}</span>
                  </Link>

                  <Link
                    href={`/dashboard/quizzes/${quiz.id}/analytics`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted transition-colors"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>{t.analytics}</span>
                  </Link>

                  <Link
                    href={`/dashboard/quizzes/${quiz.id}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{t.edit}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleDuplicate(quiz.id)}
                    disabled={busyId === quiz.id}
                    title="Duplicate quiz"
                    aria-label={`Duplicate ${quiz.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Files className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(quiz)}
                    disabled={busyId === quiz.id}
                    title="Delete quiz"
                    aria-label={`Delete ${quiz.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={t.deleteTitle}
        description={`"${deleteTarget?.title ?? ""}"`}
        confirmLabel={t.deleteConfirm}
        cancelLabel={t.cancel}
        destructive
        loading={busyId === deleteTarget?.id}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
