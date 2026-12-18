"use client";

import { useT } from "@/lib/i18n/useLocale";
import { useWide } from "@/lib/useWide";
import { yearStore } from "@/lib/year";
import { StudyOptions } from "./shell/StudyOptions";
import { Timer } from "./Timer";

export function StudyRoom() {
  const t = useT();
  const wide = useWide();
  const year = yearStore.use();

  return (
    <div className="@container my-auto flex flex-col items-center gap-10 px-2 py-8 sm:px-6">
      <h1 className="sr-only">{t.nav.studyRoom}</h1>
      <Timer />
      {/* On wide screens these sit in the panel under the radio. */}
      {!wide && year && <StudyOptions year={year} />}
    </div>
  );
}
