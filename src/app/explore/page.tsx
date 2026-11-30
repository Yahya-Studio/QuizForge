import Link from "next/link";
import { Clock, FileQuestion, Search, Users } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "@/lib/i18n-server";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ q }, { t }] = await Promise.all([searchParams, getTranslations()]);
  const query = q?.trim() ?? "";

  let quizzes: Array<{
    id: string;
    slug: string;
    title: string;
    description: string | null;
    coverImageUrl: string | null;
    timeLimitMinutes: number | null;
    owner: { name: string };
    _count: { questions: number; attempts: number };
  }> = [];
  let dbError = false;

  try {
    quizzes = await prisma.quiz.findMany({
      where: {
        status: "PUBLISHED",
        visibility: "PUBLIC",
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: "insensitive" } },
                { description: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        owner: { select: { name: true } },
        _count: { select: { questions: true, attempts: true } },
      },
    });
  } catch {
    dbError = true;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {t.explore.title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.explore.subtitle}
            </p>
          </div>

          <form action="/explore" method="GET" className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder={t.explore.searchPlaceholder}
              aria-label={t.explore.searchPlaceholder}
              className="w-full rounded-xl border border-border bg-surface ps-9 pe-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none"
            />
          </form>
        </div>

        {dbError ? (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-8 text-center">
            <p className="text-base font-semibold text-foreground">
              Database connection is not ready yet.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Ensure PostgreSQL is running, the database exists, and{" "}
              <code className="font-mono">npx prisma migrate dev</code> has been
              executed.
            </p>
          </div>
        ) : quizzes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
            <p className="text-base font-medium text-foreground">
              {t.explore.empty}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.explore.emptyHint}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {quizzes.map((quiz) => (
              <Link
                key={quiz.id}
                href={`/q/${quiz.slug}`}
                className="group rounded-2xl border border-border bg-surface overflow-hidden shadow-sm hover:border-brand/50 hover:shadow-md transition-all flex flex-col"
              >
                {quiz.coverImageUrl && (
                  <div className="h-36 w-full overflow-hidden bg-surface-muted border-b border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={quiz.coverImageUrl}
                      alt=""
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">
                      {t.home.by} {quiz.owner.name}
                    </p>
                    <h2 className="text-lg font-semibold text-foreground group-hover:text-brand transition-colors line-clamp-2">
                      {quiz.title}
                    </h2>
                    {quiz.description && (
                      <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                        {quiz.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <FileQuestion className="h-3.5 w-3.5" />
                        {quiz._count.questions}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {quiz.timeLimitMinutes
                          ? `${quiz.timeLimitMinutes}m`
                          : "∞"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {quiz._count.attempts}
                      </span>
                    </div>
                    <span className="font-semibold text-brand">
                      {t.explore.start}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
