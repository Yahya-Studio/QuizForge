import { cookies } from "next/headers";
import { dictionary, LOCALE_COOKIE, normalizeLocale, type Locale } from "@/lib/i18n";

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  return normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
}

export async function getTranslations() {
  const locale = await getLocale();
  return {
    locale,
    t: dictionary[locale],
  };
}
