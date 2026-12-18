import Link from "next/link";
import type { FocusEvent } from "react";
import type { Subject } from "@/lib/courses/catalog";
import { wrapName } from "@/lib/courses/graph";
import { FILE_NAME_MAX, STAR_NAME_MAX } from "@/lib/courses/useFloatingGraph";
import { countStudied } from "@/lib/courses/progress";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import type { Year } from "@/lib/year";

type Studied = { studied: ReadonlySet<string> };

/** A paper outline keeps text readable over lines and dots. */
const text = "stroke-paper stroke-[4px] [paint-order:stroke] [stroke-linejoin:round]";
/** Set by useFloatingGraph: stars and names stay readable from far away. */
const scaled = "[transform:scale(var(--star,1))]";
/** Without room only the code is left, until the mouse or the keyboard gets there. */
const ifRoom = "hidden group-data-named/dot:block group-hover:block group-focus-visible:block";
const nearOnly = "group-data-far/sky:hidden";

type SemesterProps = Studied & { semester: number | null; subjects: readonly Subject[]; year: Year };

export function SemesterDot({ semester, subjects, year, studied }: SemesterProps) {
  const t = useT();
  const counts = subjects.map((s) => countStudied(s, studied));
  const all = { done: counts.reduce((n, c) => n + c.done, 0), total: counts.reduce((n, c) => n + c.total, 0) };

  return (
    <g className={scaled} textAnchor="middle">
      <circle r="9" className="fill-ink-muted" />
      <text y="28" className={`fill-ink font-serif text-[17px] font-semibold ${text}`}>
        {semester ? format(t.subjects.semester, { number: semester }) : t.year.options[year]}
      </text>
      <text y="46" className={`fill-ink-muted text-[13px] ${text}`}>
        {format(t.subjects.studied, all)}
      </text>
    </g>
  );
}

type StarProps = Studied & { subject: Subject; onFocus: () => void; onBlur: () => void };

export function SubjectStar({ subject, studied, onFocus, onBlur }: StarProps) {
  const t = useT();
  const { done, total } = countStudied(subject, studied);
  const lines = wrapName(subject.name, STAR_NAME_MAX);

  return (
    <Link
      href={`/matieres/${subject.slug}`}
      draggable={false}
      aria-label={`${subject.name}, ${format(t.subjects.studied, { done, total })}`}
      // Not after a mouse click: the view would jump.
      onFocus={(e: FocusEvent<HTMLAnchorElement>) => e.currentTarget.matches(":focus-visible") && onFocus()}
      onBlur={onBlur}
      className="group"
    >
      <g className={scaled} textAnchor="middle">
        <circle r="26" strokeWidth="6" className="fill-paper stroke-node-off transition-colors duration-150 group-hover:fill-paper-line" />
        {done > 0 && (
          <circle
            data-progress
            r="26"
            strokeWidth="6"
            pathLength="100"
            strokeDasharray={`${(100 * done) / total} 100`}
            transform="rotate(-90)"
            className="fill-none stroke-moss"
          />
        )}
        <text y="4" className="fill-ink text-[13px] font-bold">{subject.code}</text>
        <text y="46" className={`fill-ink text-[14px] font-medium group-hover:underline ${text} ${ifRoom}`}>
          {lines.map((line, i) => (
            <tspan key={i} x="0" dy={i ? 15 : 0} className={i ? nearOnly : ""}>
              {line}
              {i === 0 && lines.length > 1 && <tspan className="hidden group-data-far/sky:inline">…</tspan>}
            </tspan>
          ))}
        </text>
        <g className={ifRoom}>
          <text y={46 + lines.length * 15} className={`fill-ink-muted text-[13px] tabular-nums ${text} ${nearOnly}`}>
            {format(t.galaxy.count, { done, total })}
          </text>
        </g>
      </g>
    </Link>
  );
}

/** For the mouse and touch only: with the keyboard, files are reached from their subject's table. */
export function FileDot({ title, studied, open }: { title: string; studied: boolean; open: boolean }) {
  return (
    <g aria-hidden="true">
      <circle
        r="6"
        data-studied={studied || undefined}
        className={`[transform:scale(var(--dot,1))] ${studied ? "fill-moss" : "fill-node-off"} ${open ? "stroke-ink stroke-2" : ""}`}
      />
      {/* The same size on the screen at every zoom, just under the dot. */}
      <text
        y="11"
        textAnchor="middle"
        className={`hidden fill-ink-muted text-[11px] [transform:translateY(calc(var(--dot,1)*6px))_scale(var(--name,1))] group-data-named/dot:block ${text}`}
      >
        {title.length > FILE_NAME_MAX ? `${title.slice(0, FILE_NAME_MAX - 1).trimEnd()}…` : title}
      </text>
    </g>
  );
}
