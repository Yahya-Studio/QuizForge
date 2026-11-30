"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Play } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

interface QuizStartCardProps {
  slug: string;
  isAuthenticated: boolean;
  hasActiveAttempt: boolean;
  allowed: boolean;
  blockedReason?: string;
  blockedMessage?: string;
}

export function QuizStartCard({
  slug,
  isAuthenticated,
  hasActiveAttempt,
  allowed,
  blockedReason,
  blockedMessage,
}: QuizStartCardProps) {
  const { t } = useLocale();
  const router = useRouter();
  const [participantName, setParticipantName] = useState("");
  const [participantEmail, setParticipantEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/quizzes/${slug}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantName: participantName.trim() || undefined,
          participantEmail: participantEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to start quiz");
        setLoading(false);
        return;
      }

      router.push(`/q/${slug}/attempt/${data.attemptId}`);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  if (!allowed) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm text-amber-800 dark:text-amber-200">
        <p className="font-semibold">{blockedMessage}</p>
        {blockedReason === "PRIVATE_AUTH_REQUIRED" && (
          <Link
            href={`/login?callbackUrl=/q/${slug}`}
            className="mt-3 inline-flex items-center rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover transition-colors"
          >
            {t.quiz.signInToContinue}
          </Link>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleStart} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </div>
      )}

      {!isAuthenticated && !hasActiveAttempt && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="guest-name"
              className="block text-xs font-medium text-muted-foreground mb-1"
            >
              {t.quiz.yourName}
            </label>
            <input
              id="guest-name"
              type="text"
              maxLength={80}
              value={participantName}
              onChange={(e) => setParticipantName(e.target.value)}
              placeholder={t.quiz.guestPlaceholder}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="guest-email"
              className="block text-xs font-medium text-muted-foreground mb-1"
            >
              {t.quiz.yourEmail}
            </label>
            <input
              id="guest-email"
              type="email"
              maxLength={120}
              value={participantEmail}
              onChange={(e) => setParticipantEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
            />
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white hover:bg-brand-hover transition-colors shadow-sm cursor-pointer disabled:opacity-60"
      >
        <Play className="h-4 w-4" />
        <span>
          {loading
            ? t.quiz.preparing
            : hasActiveAttempt
            ? t.quiz.resumeBtn
            : t.quiz.startBtn}
        </span>
      </button>
    </form>
  );
}
