"use client";

import { useT } from "@/lib/i18n/useLocale";
import { years, yearStore, type Year } from "@/lib/year";

type Props = { headingId: string; onChosen?: (year: Year) => void };

export function YearChoice({ headingId, onChosen }: Props) {
  const t = useT();
  const current = yearStore.use();

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="flex flex-col gap-2">
        <h2 id={headingId} className="font-serif text-2xl font-semibold sm:text-3xl">
          {t.year.heading}
        </h2>
        <p className="text-ink-muted">{t.year.intro}</p>
      </div>
      <div className="grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-3">
        {years.map((year) => (
          <button
            key={year}
            type="button"
            aria-pressed={current === year}
            onClick={() => {
              yearStore.set(year);
              onChosen?.(year);
            }}
            className={`flex min-h-20 cursor-pointer flex-col items-center justify-center rounded-xl border px-4 py-3 transition-colors duration-150 ${
              current === year
                ? "border-ink bg-ink text-paper"
                : "border-paper-line bg-paper text-ink hover:border-ink-muted"
            }`}
          >
            <span className="font-serif text-2xl font-semibold">{year}</span>
            <span className={`text-sm ${current === year ? "text-paper" : "text-ink-muted"}`}>
              {t.year.options[year]}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
