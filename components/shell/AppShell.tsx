"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { HelpPanel } from "@/components/help/HelpPanel";
import { MusicPanel } from "@/components/music/MusicPanel";
import { PageCorner } from "@/components/PageFold";
import { TimerProvider, useTimerContext } from "@/components/TimerProvider";
import { YearChoice } from "@/components/YearChoice";
import { YearDialog } from "@/components/YearDialog";
import { useLocale, useT } from "@/lib/i18n/useLocale";
import { useIsClient } from "@/lib/storage";
import { useWide } from "@/lib/useWide";
import { yearStore, type Year } from "@/lib/year";
import { Sidebar } from "./Sidebar";
import { StudyOptions } from "./StudyOptions";
import { TopBar } from "./TopBar";

/** The frame around every page. It stays mounted, so the timer and the music go on while pages change. */
export function AppShell({ children }: { children: ReactNode }) {
  // The saved year and timer are only known in the browser; show nothing until then to avoid a flash.
  return useIsClient() ? <Shell>{children}</Shell> : null;
}

function Shell({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const t = useT();
  const year = yearStore.use();

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <TimerProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        {t.a11y.skipToMain}
      </a>
      {year ? <Desk year={year}>{children}</Desk> : <FirstVisit />}
    </TimerProvider>
  );
}

function FirstVisit() {
  return (
    <div className="flex min-h-dvh flex-col gap-2.5 p-2.5">
      <TopBar />
      <main id="main" tabIndex={-1} className="panel flex flex-1 items-center justify-center px-4 py-10 outline-none">
        <YearChoice headingId="year-heading" />
      </main>
    </div>
  );
}

function Desk({ year, children }: { year: Year; children: ReactNode }) {
  const { state, folding } = useTimerContext();
  const wide = useWide();
  const inStudyRoom = usePathname() === "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [changingYear, setChangingYear] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  // Next to the help panel the radio joins its column, so neither covers the other.
  const radioInline = wide && (inStudyRoom || (helpOpen && radioOpen));
  const column = wide && (inStudyRoom || helpOpen);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="flex min-h-dvh flex-col gap-2.5 p-2.5 desk:h-dvh">
      <TopBar
        year={year}
        menuOpen={menuOpen}
        radioOpen={radioOpen || radioInline}
        onToggleMenu={() => setMenuOpen((open) => !open)}
        onChangeYear={() => setChangingYear(true)}
        onOpenRadio={() => {
          if (!radioInline) setRadioOpen(true);
          document.querySelector<HTMLElement>(".radio")?.focus();
        }}
        helpOpen={helpOpen}
        onToggleHelp={() => setHelpOpen((open) => !open)}
      />
      <div className="flex flex-1 flex-col gap-2.5 desk:min-h-0 desk:flex-row">
        <Sidebar year={year} open={menuOpen} onNavigate={closeMenu} onChangeYear={() => setChangingYear(true)} />
        <div className="panel relative isolate flex min-w-0 flex-1 flex-col desk:overflow-hidden">
          <PageCorner shown={state.mode !== "focus"} late={folding} />
          <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none desk:overflow-y-auto">
            {children}
          </main>
        </div>
        {/* Always the same element, in the same place in the tree: moving it would reload the player. */}
        <aside className={column ? "flex w-[356px] shrink-0 flex-col gap-2.5" : "contents"}>
          <MusicPanel inline={radioInline} open={radioOpen} onOpenChange={setRadioOpen} />
          <HelpPanel
            key={year}
            year={year}
            open={helpOpen}
            onClose={() => {
              setHelpOpen(false);
              document.getElementById("help-opener")?.focus();
            }}
          />
          {column && !helpOpen && (
            <div className="panel min-h-0 flex-1 overflow-y-auto p-4">
              <StudyOptions year={year} />
            </div>
          )}
        </aside>
      </div>
      <YearDialog open={changingYear} onClose={() => setChangingYear(false)} />
    </div>
  );
}
