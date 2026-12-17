"use client";

import { useEffect } from "react";
import { format } from "@/lib/i18n/messages";
import { useLocale, useT } from "@/lib/i18n/useLocale";
import type { Year } from "@/lib/year";
import { LanguageSwitch } from "./LanguageSwitch";

type Props = { year: Year | null; onChangeYear: () => void };

export function Header({ year, onChangeYear }: Props) {
  const locale = useLocale();
  const t = useT();

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        {t.a11y.skipToMain}
      </a>
      <header className="border-b border-paper-line">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <span className="font-serif text-lg font-semibold tracking-tight">{t.header.appName}</span>
          <div className="flex items-center gap-3">
            {year && (
              <button
                type="button"
                onClick={onChangeYear}
                aria-label={`${year} — ${format(t.header.changeYear, { year })}`}
                className="min-h-9 min-w-11 cursor-pointer rounded-full border border-paper-line px-3 text-sm font-medium transition-colors duration-150 hover:border-ink-muted"
              >
                {year}
              </button>
            )}
            <LanguageSwitch />
          </div>
        </div>
      </header>
    </>
  );
}
