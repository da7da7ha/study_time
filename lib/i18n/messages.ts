import fr from "./fr.json";
import en from "./en.json";

export type Messages = typeof fr;

export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";

// Typing `en` as Messages makes a missing or extra key a compile error.
const english: Messages = en;

export const messages: Record<Locale, Messages> = { fr, en: english };

export function isLocale(value: unknown): value is Locale {
  return locales.includes(value as Locale);
}
