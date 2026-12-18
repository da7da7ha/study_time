"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { FileType, Subject } from "@/lib/courses/catalog";
import { groupFiles, typesIn, type Group } from "@/lib/courses/files";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import type { Year } from "@/lib/year";
import { FileTable } from "./FileTable";

type Props = { subject: Subject; year: Year; studied: ReadonlySet<string> };

const countRows = (groups: Group[]) =>
  groups.reduce((n, g) => n + g.rows.reduce((m, row) => m + 1 + row.corrections.length, 0), 0);

export function FileBrowser({ subject, year, studied }: Props) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [types, setTypes] = useState<ReadonlySet<FileType>>(new Set());
  const [olderOpen, setOlderOpen] = useState(false);

  const filter = { query, types };
  const current = groupFiles(subject.files, filter);
  const older = groupFiles(subject.older, filter);
  const found = countRows(current) + countRows(older);
  const filtering = query.trim() !== "" || types.size > 0;

  const toggleType = (type: FileType) => {
    const next = new Set(types);
    if (!next.delete(type)) next.add(type);
    setTypes(next);
  };

  return (
    <>
      <div className="flex flex-col gap-3">
        <input
          type="search"
          value={query}
          aria-label={t.files.search}
          placeholder={t.files.search}
          onChange={(e) => {
            setQuery(e.target.value);
            // A search that finds older versions shows them; they can still be folded again.
            if (e.target.value.trim()) setOlderOpen(true);
          }}
          className="min-h-11 w-full rounded-xl border-2 border-paper-line bg-paper px-3 text-base placeholder:text-ink-muted hover:border-ink-muted"
        />
        <div role="group" aria-label={t.files.filter} className="flex flex-wrap gap-2">
          {typesIn([...subject.files, ...subject.older]).map((type) => {
            const on = types.has(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={on}
                onClick={() => toggleType(type)}
                className={`flex min-h-9 cursor-pointer items-center gap-1 rounded-full border px-3 text-sm transition-colors duration-150 ${
                  on ? "border-ink bg-ink text-paper" : "border-node-off text-ink-muted hover:border-ink-muted hover:text-ink"
                }`}
              >
                {on && <Icon name="check" className="size-4" />}
                {t.files.types[type]}
              </button>
            );
          })}
        </div>
        <p role="status" className={filtering ? "text-sm text-ink-muted" : "sr-only"}>
          {filtering ? format(found === 0 ? t.files.none : t.files.found, { count: found }) : ""}
        </p>
      </div>

      {current.length > 0 && <FileTable caption={subject.name} groups={current} year={year} studied={studied} />}

      {older.length > 0 && (
        <details
          open={olderOpen}
          onToggle={(e) => setOlderOpen(e.currentTarget.open)}
          className="rounded-xl border-2 border-paper-line"
        >
          <summary className="min-h-11 cursor-pointer px-4 py-3 font-medium">
            {t.files.older} ({countRows(older)})
          </summary>
          <div className="border-t-2 border-paper-line px-3 pb-3">
            <p className="py-3 text-sm text-ink-muted">{t.files.olderNote}</p>
            <FileTable caption={t.files.older} groups={older} year={year} studied={studied} />
          </div>
        </details>
      )}
    </>
  );
}
