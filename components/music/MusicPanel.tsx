"use client";

import { useEffect, useRef } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { useT } from "@/lib/i18n/useLocale";
import { useMusic } from "@/lib/music/MusicProvider";
import type { Track } from "@/lib/music/search";
import { useSessionsToday } from "@/lib/tree/useSessionsToday";
import { MusicPicker } from "./MusicPicker";
import { SeekBar } from "./SeekBar";
import { WoodSlice } from "./WoodSlice";

type Props = { inline: boolean; open: boolean; onOpenChange: (open: boolean) => void };

/** The radio. `inline` gives it a place in the study room on wide screens; elsewhere it floats once opened. */
export function MusicPanel({ inline, open, onOpenChange }: Props) {
  if (!inline && !open) return null;
  return <Radio inline={inline} onOpenChange={onOpenChange} />;
}

function Radio({ inline, onOpenChange }: Omit<Props, "open">) {
  const t = useT();
  const music = useMusic();
  const { track, phase, volume } = music;
  const sessions = useSessionsToday();
  const sectionRef = useRef<HTMLElement>(null);
  const openedByButton = useRef(!inline);

  useEffect(() => {
    if (!openedByButton.current) return;
    sectionRef.current?.focus();
    // Docked at the bottom, the radio takes room on small screens: bring the timer back into view above it.
    if (window.matchMedia("(width < 78rem) and (min-height: 601px)").matches) {
      document.querySelector('[role="timer"]')?.scrollIntoView({ block: "center" });
    }
  }, []);

  const close = () => {
    music.stop();
    onOpenChange(false);
    document.getElementById("radio-opener")?.focus();
  };

  const on = phase === "playing" || phase === "loading";
  const status =
    phase === "off" ? t.music.choose : phase === "error" ? t.music.error : music.skipped ? t.music.skipped : t.music.status[phase];

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby="radio-heading"
      data-radio={inline ? "inline" : "open"}
      className="radio z-10 border-t-2 border-paper-line bg-paper px-2 pt-2 min-[360px]:px-3 desk:rounded-[14px] desk:border-2"
    >
      <div className="mx-auto max-w-[326px]">
        <div className="flex gap-3">
          <WoodSlice image={track?.image ?? null} sessions={sessions} turning={phase === "playing"} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 id="radio-heading" className="font-serif font-semibold">
                {t.music.heading}
              </h2>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={volume}
                aria-label={t.music.volume}
                title={t.music.volume}
                onChange={(e) => music.setVolume(e.target.valueAsNumber)}
                className="ml-auto h-8 w-18 min-w-0 cursor-pointer accent-ink-muted"
              />
              <IconButton label={t.music.close} onClick={close} icon="close" className="-mr-1.5 w-8" />
            </div>
            <p role="status" className="text-xs text-ink-muted">
              {status}
            </p>
            {track && <NowPlaying track={track} />}
          </div>
        </div>
        <div className="flex items-center gap-1 py-1">
          <IconButton label={t.music.previous} onClick={music.previous} disabled={!track} icon="previous" className="w-9" />
          <button
            type="button"
            aria-label={on ? t.music.pause : t.music.play}
            title={on ? t.music.pause : t.music.play}
            disabled={!track}
            onClick={on ? music.pause : music.resume}
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-ink text-paper transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:bg-node-off"
          >
            <Icon name={on ? "pause" : "play"} />
          </button>
          <IconButton label={t.music.next} onClick={music.next} disabled={!music.hasNext} icon="next" className="w-9" />
          <SeekBar />
        </div>
        {/* Once something plays the radio counts as open, so it follows the student to other pages. */}
        <MusicPicker onPicked={() => onOpenChange(true)} />
      </div>
    </section>
  );
}

/** Jamendo's terms and the licences ask for all of this: title, artist, licence, and a link to the track's page. */
function NowPlaying({ track }: { track: Track }) {
  const t = useT();
  const newTab = `(${t.web.newTab})`;
  return (
    <div className="text-sm leading-tight">
      <p title={track.title} className="line-clamp-2 font-medium wrap-anywhere">
        {track.title}
      </p>
      <p title={track.artist} className="truncate text-ink-muted">
        {track.artist}
      </p>
      <p className="flex flex-wrap gap-x-2 text-xs text-ink-muted">
        {[
          { href: track.page, text: t.music.onJamendo },
          { href: track.licence.url, text: track.licence.name },
        ].map(({ href, text }) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center underline underline-offset-2 hover:text-ink">
            {text}
            <span className="sr-only"> {newTab}</span>
          </a>
        ))}
      </p>
    </div>
  );
}

type IconButtonProps = { label: string; onClick: () => void; disabled?: boolean; icon: IconName; className: string };

function IconButton({ label, onClick, disabled, icon, className }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-10 shrink-0 cursor-pointer items-center justify-center text-ink-muted transition-colors duration-150 hover:text-ink disabled:cursor-not-allowed disabled:text-node-off ${className}`}
    >
      <Icon name={icon} />
    </button>
  );
}
