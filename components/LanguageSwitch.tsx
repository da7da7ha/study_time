"use client";

import { locales } from "@/lib/i18n/messages";
import { setLocale, useLocale, useT } from "@/lib/i18n/useLocale";

export function LanguageSwitch() {
  const current = useLocale();
  const t = useT();

  return (
    <div
      role="group"
      aria-label={t.header.languageLabel}
      className="flex rounded-full border border-paper-line p-0.5 text-sm"
    >
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <button
            key={locale}
            type="button"
            lang={locale}
            aria-pressed={active}
            aria-label={t.header.languageNames[locale]}
            onClick={() => setLocale(locale)}
            className={`min-h-9 min-w-11 cursor-pointer rounded-full px-3 font-medium uppercase tracking-wide transition-colors duration-150 ${
              active ? "bg-ink text-paper" : "text-ink-muted hover:text-ink"
            }`}
          >
            {locale}
          </button>
        );
      })}
    </div>
  );
}
