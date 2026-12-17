"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n/useLocale";
import { useIsClient } from "@/lib/storage";
import { yearStore } from "@/lib/year";
import { Header } from "./Header";
import { StudyPicker } from "./StudyPicker";
import { Timer } from "./Timer";
import { TimerSettings } from "./TimerSettings";
import { YearChoice } from "./YearChoice";
import { YearDialog } from "./YearDialog";

export function Home() {
  // The saved year is only known in the browser; render nothing until then to avoid a flash.
  const isClient = useIsClient();
  const year = yearStore.use();
  const [changingYear, setChangingYear] = useState(false);
  const t = useT();

  return (
    <>
      <Header year={year} onChangeYear={() => setChangingYear(true)} />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-10 px-4 py-10 focus:outline-none sm:px-6"
      >
        <h1 className="sr-only">{t.header.appName}</h1>
        {isClient &&
          (year === null ? (
            <YearChoice headingId="year-heading" />
          ) : (
            <>
              <StudyPicker year={year} />
              <Timer />
              <TimerSettings />
            </>
          ))}
      </main>
      <YearDialog open={changingYear} onClose={() => setChangingYear(false)} />
    </>
  );
}
