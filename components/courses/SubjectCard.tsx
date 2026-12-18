"use client";

import Link from "next/link";
import type { Subject } from "@/lib/courses/catalog";
import { typesIn } from "@/lib/courses/files";
import { countStudied } from "@/lib/courses/progress";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { ProgressBar } from "./ProgressBar";

export function SubjectCard({ subject, studied }: { subject: Subject; studied: ReadonlySet<string> }) {
  const t = useT();
  const count = countStudied(subject, studied);

  return (
    <li className="panel relative flex flex-col gap-3 p-[18px] transition-colors duration-150 hover:border-ink-muted">
      <span aria-hidden="true" className="grid h-12 min-w-12 place-items-center self-start rounded-xl bg-paper-line px-2 text-sm font-bold">
        {subject.code}
      </span>
      <h3 className="font-serif text-lg leading-snug font-semibold">
        <Link href={`/matieres/${subject.slug}`} className="after:absolute after:inset-0 after:content-['']">
          {subject.name}
        </Link>
      </h3>
      <ul className="flex flex-1 flex-wrap content-start gap-1.5">
        {typesIn(subject.files).map((type) => (
          <li key={type} className="rounded-full border border-node-off px-2 py-0.5 text-xs text-ink-muted">
            {subject.files.filter((f) => f.type === type).length} {t.files.types[type]}
          </li>
        ))}
      </ul>
      <ProgressBar {...count} />
      <p className="text-sm text-ink-muted">{format(t.subjects.studied, count)}</p>
    </li>
  );
}
