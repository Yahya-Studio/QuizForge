"use client";

import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n";

export function LanguageToggle({ locale }: { locale: Locale }) {
  const router = useRouter();

  const toggle = () => {
    const nextLocale: Locale = locale === "ar" ? "en" : "ar";
    document.cookie = `${LOCALE_COOKIE}=${nextLocale}; path=/; max-age=${
      60 * 60 * 24 * 365
    }; SameSite=Lax`;
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
      title={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-muted transition-colors cursor-pointer"
    >
      <Languages className="h-3.5 w-3.5 text-brand" />
      <span>{locale === "ar" ? "EN" : "عربي"}</span>
    </button>
  );
}
