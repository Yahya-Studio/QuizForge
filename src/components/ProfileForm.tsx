"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateProfileAction } from "@/actions/auth";
import { useLocale } from "@/components/LocaleProvider";

export function ProfileForm({
  initialName,
  email,
  initialBio,
}: {
  initialName: string;
  email: string;
  initialBio: string;
}) {
  const { t } = useLocale();
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);

    const res = await updateProfileAction({ name, bio });
    setSaving(false);

    if (!res.success) {
      setStatus({ type: "error", message: res.error });
      return;
    }

    setStatus({ type: "success", message: t.settings.savedMsg });
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {status && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            status.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
          }`}
        >
          {status.message}
        </div>
      )}

      <div>
        <label
          htmlFor="profile-email"
          className="block text-sm font-medium text-foreground mb-1.5"
        >
          {t.settings.emailLabel}
        </label>
        <input
          id="profile-email"
          type="email"
          value={email}
          disabled
          className="w-full rounded-xl border border-border bg-surface-muted px-3.5 py-2.5 text-sm text-muted-foreground cursor-not-allowed"
        />
      </div>

      <div>
        <label
          htmlFor="profile-name"
          className="block text-sm font-medium text-foreground mb-1.5"
        >
          {t.settings.nameLabel}
        </label>
        <input
          id="profile-name"
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="qf-input w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="profile-bio"
          className="block text-sm font-medium text-foreground mb-1.5"
        >
          {t.settings.bioLabel}
        </label>
        <textarea
          id="profile-bio"
          rows={3}
          maxLength={400}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder={t.settings.bioPlaceholder}
          className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-brand focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors cursor-pointer disabled:opacity-60"
      >
        {saving ? t.settings.saving : t.settings.save}
      </button>
    </form>
  );
}
