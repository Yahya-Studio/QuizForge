import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getTranslations } from "@/lib/i18n-server";

export default async function HomePage() {
  const [user, { t }] = await Promise.all([
    getCurrentUser().catch(() => null),
    getTranslations(),
  ]);

  let featuredQuizzes: Array<{
    id: string;
    slug: string;
    title: string;
    description: string | null;
    timeLimitMinutes: number | null;
    owner: { name: string };
    _count: { questions: number; attempts: number };
  }> = [];

  try {
    featuredQuizzes = await prisma.quiz.findMany({
      where: { status: "PUBLISHED", visibility: "PUBLIC" },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: {
        owner: { select: { name: true } },
        _count: { select: { questions: true, attempts: true } },
      },
    });
  } catch {
    featuredQuizzes = [];
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-brand mb-6">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t.home.badge}</span>
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl">
                {t.home.titleStart}
                <span className="text-brand">{t.home.titleHighlight}</span>
                {t.home.titleEnd}
              </h1>
              <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
                {t.home.subtitle}
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href={user ? "/dashboard" : "/register"}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-hover transition-colors"
                >
                  <span>{user ? t.home.ctaAuth : t.home.ctaGuest}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-6 py-3.5 text-sm font-semibold text-foreground hover:bg-surface-muted transition-colors"
                >
                  {t.home.ctaExplore}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              {t.home.featuresTitle}
            </h2>
            <p className="mt-3 text-muted-foreground">
              {t.home.featuresSubtitle}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Zap, title: t.home.f1Title, desc: t.home.f1Desc },
              { icon: Clock, title: t.home.f2Title, desc: t.home.f2Desc },
              { icon: ShieldCheck, title: t.home.f3Title, desc: t.home.f3Desc },
              { icon: Lock, title: t.home.f4Title, desc: t.home.f4Desc },
              { icon: BarChart3, title: t.home.f5Title, desc: t.home.f5Desc },
              { icon: CheckCircle2, title: t.home.f6Title, desc: t.home.f6Desc },
            ].map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-border bg-surface p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand mb-4">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Featured Public Quizzes */}
        {featuredQuizzes.length > 0 && (
          <section className="border-t border-border bg-surface-muted/40 py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">
                    {t.home.recentTitle}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t.home.recentSubtitle}
                  </p>
                </div>
                <Link
                  href="/explore"
                  className="text-sm font-semibold text-brand hover:underline inline-flex items-center gap-1"
                >
                  {t.home.viewAll}{" "}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </div>

              <div className="grid gap-6 md:grid-cols-3">
                {featuredQuizzes.map((quiz) => (
                  <Link
                    key={quiz.id}
                    href={`/q/${quiz.slug}`}
                    className="group rounded-2xl border border-border bg-surface p-6 shadow-sm hover:border-brand/50 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
                        <span>
                          {t.home.by} {quiz.owner.name}
                        </span>
                        <span>
                          {quiz._count.questions} {t.home.questionsCount}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-foreground group-hover:text-brand transition-colors line-clamp-2">
                        {quiz.title}
                      </h3>
                      {quiz.description && (
                        <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                          {quiz.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-5 pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {quiz.timeLimitMinutes
                          ? `${quiz.timeLimitMinutes} ${t.home.min}`
                          : t.home.noTimeLimit}
                      </span>
                      <span className="font-semibold text-brand">
                        {t.home.takeQuiz}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-border bg-surface py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <Sparkles className="h-4 w-4 text-brand" />
            <span>{t.brand}</span>
          </div>
          <p>
            © {new Date().getFullYear()} {t.home.footer}
          </p>
        </div>
      </footer>
    </div>
  );
}
