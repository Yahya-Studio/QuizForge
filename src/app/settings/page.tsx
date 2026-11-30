import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getTranslations } from "@/lib/i18n-server";
import { Navbar } from "@/components/Navbar";
import { ProfileForm } from "@/components/ProfileForm";

export default async function SettingsPage() {
  const [user, { t }] = await Promise.all([
    getCurrentUser(),
    getTranslations(),
  ]);
  if (!user) {
    redirect("/login?callbackUrl=/settings");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-foreground">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.settings.subtitle}
        </p>

        <div className="mt-8 rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
          <ProfileForm
            initialName={user.name}
            email={user.email}
            initialBio={user.bio ?? ""}
          />
        </div>
      </main>
    </div>
  );
}
