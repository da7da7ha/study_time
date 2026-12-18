"use client";

import { useRouter } from "next/navigation";
import type { CourseFile } from "@/lib/courses/catalog";
import { formatSize, type Group } from "@/lib/courses/files";
import { format } from "@/lib/i18n/messages";
import { useLocale, useT } from "@/lib/i18n/useLocale";
import { pickChapter, studyStore } from "@/lib/study";
import { markStudied } from "@/lib/studied";
import type { Year } from "@/lib/year";

type TableProps = { caption: string; groups: Group[]; year: Year; studied: ReadonlySet<string> };

/**
 * A real table. In a narrow box each row becomes two lines; the explicit roles keep it a table
 * for screen readers, because changing `display` removes the built-in ones.
 */
export function FileTable({ caption, groups, year, studied }: TableProps) {
  const t = useT();
  const pickedId = studyStore.use()[year];
  const heading = "px-2 py-2 text-left font-medium";

  return (
    <div className="@container">
      <table role="table" className="block w-full text-sm @min-[42rem]:table">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup" className="sr-only text-xs text-ink-muted @min-[42rem]:not-sr-only @min-[42rem]:table-header-group">
          <tr role="row">
            <th role="columnheader" className={heading}>{t.files.title}</th>
            <th role="columnheader" className={heading}>{t.files.type}</th>
            <th role="columnheader" className={`${heading} text-right`}>{t.files.size}</th>
            <th role="columnheader" className={`${heading} text-center`}>{t.files.studied}</th>
            <th role="columnheader" className={heading}><span className="sr-only">{t.files.actions}</span></th>
          </tr>
        </thead>
        {groups.map(({ type, rows }) => (
          <tbody key={type} role="rowgroup" className="block @min-[42rem]:table-row-group">
            <tr role="row" className="block @min-[42rem]:table-row">
              <th role="rowheader" colSpan={5} className="block px-2 pt-5 pb-2 text-left font-serif text-base font-semibold @min-[42rem]:table-cell">
                {t.files.types[type]}
              </th>
            </tr>
            {rows.flatMap(({ file, corrections }) =>
              [file, ...corrections].map((f) => (
                <FileRow key={f.id} file={f} under={f !== file} picked={f.id === pickedId} studied={studied.has(f.id)} year={year} />
              )),
            )}
          </tbody>
        ))}
      </table>
    </div>
  );
}

type RowProps = { file: CourseFile; under: boolean; picked: boolean; studied: boolean; year: Year };

const action =
  "inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-node-off px-2.5 whitespace-nowrap transition-colors duration-150 hover:border-ink-muted hover:bg-paper-line";

function FileRow({ file, under, picked, studied, year }: RowProps) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const cell = "@min-[42rem]:table-cell @min-[42rem]:px-2 @min-[42rem]:py-1.5 @min-[42rem]:align-middle";

  return (
    <tr
      role="row"
      data-file={file.id}
      className={`flex flex-wrap items-center gap-x-3 border-t border-paper-line px-2 py-2 @min-[42rem]:table-row ${picked ? "bg-paper-line" : ""}`}
    >
      <td role="cell" className={`min-w-0 flex-[1_0_calc(100%-4rem)] wrap-anywhere ${cell} ${under ? "pl-5 @min-[42rem]:pl-7" : ""}`}>
        {under && <span aria-hidden="true" className="mr-1.5 text-ink-muted">↳</span>}
        {file.title}
      </td>
      <td role="cell" className={`order-1 text-ink-muted ${cell} ${under ? "pl-5" : ""}`}>{t.files.types[file.type]}</td>
      <td role="cell" className={`order-1 text-right whitespace-nowrap text-ink-muted tabular-nums ${cell}`}>{formatSize(file.size, locale)}</td>
      <td role="cell" className={`text-center ${cell}`}>
        <label className="inline-grid size-10 cursor-pointer place-items-center">
          <input
            type="checkbox"
            checked={studied}
            aria-label={format(t.files.markStudied, { title: file.title })}
            onChange={(e) => markStudied(file.id, e.target.checked)}
            className="size-5 cursor-pointer accent-moss"
          />
        </label>
      </td>
      <td role="cell" className={`order-2 ml-auto text-right ${cell}`}>
        <span className="inline-flex gap-2">
          <button
            type="button"
            aria-label={format(t.files.studyFile, { title: file.title })}
            onClick={() => {
              pickChapter(year, file.id);
              router.push("/");
            }}
            className={action}
          >
            {t.files.study}
          </button>
          <a
            href={file.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={format(t.files.openFile, { title: file.title })}
            className={action}
          >
            {t.files.open}
          </a>
        </span>
      </td>
    </tr>
  );
}
