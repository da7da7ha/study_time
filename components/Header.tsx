"use client";

import { useEffect } from "react";
import { useLocale, useT } from "@/lib/i18n/useLocale";
import { LanguageSwitch } from "./LanguageSwitch";

export function Header() {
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
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <span className="font-serif text-lg font-semibold tracking-tight">
            {t.header.appName}
          </span>
          <LanguageSwitch />
        </div>
      </header>
    </>
  );
}
