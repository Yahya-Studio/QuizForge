import Link from "next/link";
import { Sparkles, LayoutDashboard, Settings, LogOut } from "lucide-react";
import { getCurrentUser, signOut } from "@/lib/auth";
import { getTranslations } from "@/lib/i18n-server";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";

export async function Navbar() {
  const [user, { locale, t }] = await Promise.all([
    getCurrentUser().catch(() => null),
    getTranslations(),
  ]);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-bold text-lg tracking-tight text-foreground"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </span>
            <span>{t.brand}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <Link
              href="/explore"
              className="rounded-lg px-3 py-2 text-muted-foreground hover:bg-surface-muted hover:text-foreground transition-colors"
            >
              {t.nav.explore}
            </Link>
            {user && (
              <>
                <Link
                  href="/dashboard"
                  className="rounded-lg px-3 py-2 text-muted-foreground hover:bg-surface-muted hover:text-foreground transition-colors"
                >
                  {t.nav.dashboard}
                </Link>
                <Link
                  href="/settings"
                  className="rounded-lg px-3 py-2 text-muted-foreground hover:bg-surface-muted hover:text-foreground transition-colors"
                >
                  {t.nav.profile}
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <LanguageToggle locale={locale} />
          <ThemeToggle />

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-hover transition-colors"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">{t.nav.dashboard}</span>
              </Link>
              <Link
                href="/settings"
                aria-label={t.nav.profile}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground transition-colors md:hidden"
              >
                <Settings className="h-4 w-4" />
              </Link>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <button
                  type="submit"
                  aria-label={t.nav.signOut}
                  title={t.nav.signOut}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">{t.nav.signOut}</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-foreground hover:bg-surface-muted transition-colors"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-brand px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-hover transition-colors shadow-sm"
              >
                {t.nav.getStarted}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
