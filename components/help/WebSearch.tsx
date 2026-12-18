"use client";

import { useState } from "react";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { cleanQuery } from "@/lib/query";
import { MAX_WEB_QUERY } from "@/lib/web/search";
import type { useWebSearch } from "@/lib/web/useWebSearch";

type Props = ReturnType<typeof useWebSearch> & { query: string; onQuery: (query: string) => void };

/** Nothing is searched before Enter. Results open in a new tab: many sites refuse to be shown inside another one. */
export function WebSearch({ search, run, query, onQuery }: Props) {
  const t = useT();
  const [bad, setBad] = useState(false);
  const results = search.status === "done" ? search.results : [];
  const message = bad
    ? t.web.errors.badQuery
    : search.status === "loading"
      ? t.web.searching
      : search.status === "error"
        ? t.web.errors[search.error]
        : search.status === "done"
          ? results.length > 0
            ? format(t.web.found, { count: results.length })
            : t.web.none
          : t.web.intro;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const ready = cleanQuery(query, MAX_WEB_QUERY) !== null;
          setBad(!ready);
          if (ready) void run(query);
        }}
      >
        <input
          type="search"
          data-help-field
          value={query}
          maxLength={MAX_WEB_QUERY}
          aria-label={t.web.hint}
          placeholder={t.web.hint}
          enterKeyHint="search"
          onChange={(e) => onQuery(e.target.value)}
          className="min-h-11 w-full rounded-lg border border-node-off bg-paper px-3 text-base placeholder:text-sm placeholder:text-ink-muted hover:border-ink-muted"
        />
      </form>
      <p role="status" className="py-2 text-sm text-ink-muted">
        {message}
      </p>
      {!bad && results.length > 0 && (
        <ul aria-label={t.web.results} className="-mx-1.5 min-h-0 flex-1 overflow-y-auto">
          {results.map((result) => (
            <li key={result.url}>
              <a
                href={result.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-lg px-1.5 py-2 text-sm hover:bg-paper-line"
              >
                <span className="block font-medium wrap-anywhere group-hover:underline">
                  {result.title}
                  <span className="sr-only"> ({t.web.newTab})</span>
                </span>
                <span className="block truncate text-xs text-ink-muted">{result.site}</span>
                <span className="mt-0.5 line-clamp-2 wrap-anywhere">{result.extract}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
