import type { Metadata } from "next";
import Script from "next/script";
import { getLocale } from "@/lib/i18n-server";
import { LocaleProvider } from "@/components/LocaleProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuizForge — منصة إنشاء وإدارة الاختبارات الإلكترونية",
  description:
    "منصة حديثة لإنشاء وإدارة ومشاركة الاختبارات الإلكترونية مع التصحيح التلقائي والتحليلات.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-150">
        <Script id="color-scheme-init" strategy="beforeInteractive">
          {`try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){document.querySelector('meta[name="color-scheme"]').content=s;}}catch(e){}`}
        </Script>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
