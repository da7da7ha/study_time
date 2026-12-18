"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { stations } from "@/data/playlists";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { stepStation } from "@/lib/music/playlist";
import { countToday } from "@/lib/music/rings";
import { useMusic } from "@/lib/music/useMusic";
import { PLAYER_SIZE } from "@/lib/music/youtube";
import { sessionsStore } from "@/lib/sessions";
import { useIsClient } from "@/lib/storage";
import { StationDial } from "./StationDial";
import { WoodRecord } from "./WoodRecord";

/** Lives in the root layout, so moving between pages never reloads the player. */
export function MusicPanel() {
  return useIsClient() ? <Music /> : null;
}

function useSessionsToday(): number {
  const sessions = sessionsStore.use();
  const [now, setNow] = useState(() => Date.now());

  // Keeps the count right when the page stays open past midnight.
  useEffect(() => {
    const update = () => setNow(Date.now());
    const id = window.setInterval(update, 30_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // A session can end between two updates of `now`.
  return countToday(sessions, Math.max(now, sessions.at(-1)?.endedAt ?? 0));
}

function Music() {
  const t = useT();
  const today = useSessionsToday();
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (!open && returnFocus.current) openerRef.current?.focus();
    returnFocus.current = open;
  }, [open]);

  const todayText = format(t.music.today, { count: today });

  if (open) return <Radio today={today} todayText={todayText} onClose={() => setOpen(false)} />;

  return (
    <button
      ref={openerRef}
      type="button"
      data-radio="closed"
      onClick={() => setOpen(true)}
      className="fixed right-4 bottom-4 z-10 flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-paper-line bg-paper py-1 pr-4 pl-2 text-sm text-ink-muted transition-colors duration-150 hover:border-ink-muted hover:text-ink sm:right-6 sm:bottom-6"
    >
      <WoodRecord sessions={today} className="size-8" />
      {t.music.heading}
      <span className="sr-only">. {todayText}</span>
    </button>
  );
}

type RadioProps = { today: number; todayText: string; onClose: () => void };

function Radio({ today, todayText, onClose }: RadioProps) {
  const t = useT();
  const { screenRef, station, phase, volume, pick, toggle, setVolume } = useMusic();
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    sectionRef.current?.focus();
    // Docked at the bottom, the radio takes room on small screens: bring the timer back into view above it.
    if (window.matchMedia("(max-width: 1247px) and (min-height: 601px)").matches) {
      document.querySelector('[role="timer"]')?.scrollIntoView({ block: "center" });
    }
  }, []);

  const on = phase === "playing" || phase === "loading";
  const name = station ? t.music.names[station.id] : "";
  const status =
    phase === "off" ? "" : phase === "error" ? t.music.error : format(t.music.status[phase], { name });

  const step = (by: 1 | -1) => {
    const next = stepStation(stations, station?.id ?? null, by);
    if (next) pick(next);
  };

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby="radio-heading"
      data-radio="open"
      className="radio z-10 border-t border-paper-line bg-paper px-3 pt-3 pb-1 min-[1248px]:rounded-2xl min-[1248px]:border"
    >
      <h2 id="radio-heading" className="sr-only">
        {t.music.heading}
      </h2>
      <div className="mx-auto max-w-[326px]">
        <div className="flex gap-3">
          {/* YouTube's rules: at least 200 x 200 px, never clipped, and nothing drawn over the player. */}
          <div className="relative shrink-0 bg-paper-line" style={{ width: PLAYER_SIZE, height: PLAYER_SIZE }}>
            <div ref={screenRef} data-testid="screen" />
            {phase === "off" && (
              <p className="absolute inset-0 flex items-center justify-center p-5 text-center text-sm text-ink">
                {station && !station.playlistId ? t.music.comingSoon : t.music.choose}
              </p>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <WoodRecord sessions={today} turning={phase === "playing"} className="mx-auto size-[72px]" />
            <p className="sr-only">{todayText}</p>
            <StationDial current={station} onPick={pick} />
          </div>
        </div>
        <p role="status" className="mt-1.5 min-h-5 text-sm text-ink-muted">
          {status}
        </p>
        <div className="flex items-center">
          <IconButton label={t.music.previous} onClick={() => step(-1)}>
            <path d="M6 5v14M19 5v14L9 12z" />
          </IconButton>
          <IconButton label={on ? t.music.pause : t.music.play} onClick={toggle} disabled={!station?.playlistId}>
            {on ? <path d="M8 5v14M16 5v14" /> : <path d="M7 5v14l12-7z" />}
          </IconButton>
          <IconButton label={t.music.next} onClick={() => step(1)}>
            <path d="M18 5v14M5 5v14l10-7z" />
          </IconButton>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={volume}
            aria-label={t.music.volume}
            onChange={(e) => setVolume(e.target.valueAsNumber)}
            className="mx-2 h-11 min-w-0 flex-1 cursor-pointer accent-ink-muted"
          />
          <IconButton label={t.music.close} onClick={onClose}>
            <path d="M6 6l12 12M18 6L6 18" />
          </IconButton>
        </div>
      </div>
    </section>
  );
}

type IconButtonProps = { label: string; onClick: () => void; disabled?: boolean; children: ReactNode };

function IconButton({ label, onClick, disabled, children }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center text-ink-muted transition-colors duration-150 hover:text-ink disabled:cursor-not-allowed disabled:text-node-off"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-5 fill-none stroke-current"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </button>
  );
}
