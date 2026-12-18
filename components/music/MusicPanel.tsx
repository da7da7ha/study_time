"use client";

import { useEffect, useRef } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { useT } from "@/lib/i18n/useLocale";
import { useSearch } from "@/lib/music/useSearch";
import { useMusic } from "@/lib/music/useMusic";
import { PLAYER_SIZE } from "@/lib/music/youtube";
import { MusicSearch } from "./MusicSearch";
import { WoodSlab } from "./WoodSlab";

type Props = { inline: boolean; open: boolean; onOpenChange: (open: boolean) => void };

/**
 * The radio. `inline` gives it a place in the study room on wide screens; elsewhere it floats once opened.
 * It is one element that only changes style, so the player is never reloaded.
 */
export function MusicPanel({ inline, open, onOpenChange }: Props) {
  if (!inline && !open) return null;
  return <Radio inline={inline} onOpenChange={onOpenChange} />;
}

function Radio({ inline, onOpenChange }: Omit<Props, "open">) {
  const t = useT();
  const music = useMusic();
  const { screenRef, track, phase, volume } = music;
  const { search, run } = useSearch();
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

  // Once something is picked the radio counts as open, so it follows the student to other pages.
  const opened = <T extends unknown[]>(play: (...args: T) => void) => (...args: T) => {
    play(...args);
    onOpenChange(true);
  };

  const close = () => {
    music.stop();
    onOpenChange(false);
    document.getElementById("radio-opener")?.focus();
  };

  const on = phase === "playing" || phase === "loading";
  const title = phase === "off" ? "" : phase === "error" ? t.music.error : track?.title || t.music.link;

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby="radio-heading"
      data-radio={inline ? "inline" : "open"}
      className="radio z-10 border-t-2 border-paper-line bg-paper px-2 pt-3 min-[360px]:px-3 desk:rounded-[14px] desk:border-2"
    >
      <div className="mx-auto max-w-[326px]">
        <div className="relative isolate flex gap-2 pb-2 min-[360px]:gap-3">
          <WoodSlab />
          {/* YouTube's rules: at least 200 x 200 px, never clipped, and nothing drawn over the player. */}
          <div className="box-content shrink-0 border-2 border-ink-muted bg-paper-line" style={{ width: PLAYER_SIZE, height: PLAYER_SIZE }}>
            <div className="relative size-full">
              <div ref={screenRef} data-testid="screen" />
              {phase === "off" && (
                <p className="absolute inset-0 flex items-center justify-center p-5 text-center text-sm text-ink">{t.music.choose}</p>
              )}
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center justify-between">
              <h2 id="radio-heading" className="font-serif font-semibold">
                {t.music.heading}
              </h2>
              <IconButton label={t.music.close} onClick={close} icon="close" className="-mr-1.5 w-8" />
            </div>
            <div role="status" title={title} className="min-h-0 flex-1 text-sm leading-tight">
              {phase !== "off" && phase !== "error" && <p className="text-xs text-ink-muted">{t.music.status[phase]}</p>}
              <p className="line-clamp-3 font-medium wrap-anywhere">{title}</p>
            </div>
            <div className="flex items-center justify-between">
              <IconButton label={t.music.previous} onClick={() => opened(music.step)(-1)} disabled={!music.canPlay} icon="previous" className="w-6 min-[360px]:w-8" />
              <button
                type="button"
                aria-label={on ? t.music.pause : t.music.play}
                title={on ? t.music.pause : t.music.play}
                disabled={!music.canPlay}
                onClick={opened(music.toggle)}
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-ink text-paper transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:bg-node-off"
              >
                <Icon name={on ? "pause" : "play"} />
              </button>
              <IconButton label={t.music.next} onClick={() => opened(music.step)(1)} disabled={!music.canPlay} icon="next" className="w-6 min-[360px]:w-8" />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={volume}
              aria-label={t.music.volume}
              onChange={(e) => music.setVolume(e.target.valueAsNumber)}
              className="h-10 w-full min-w-0 cursor-pointer accent-ink-muted"
            />
          </div>
        </div>
        <MusicSearch
          search={search}
          playingId={track?.id}
          onSearch={(query) => void run(query)}
          onPlayTracks={opened(music.playTracks)}
          onPlayPlaylist={opened(music.playPlaylist)}
        />
      </div>
    </section>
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
      className={`flex h-11 shrink-0 cursor-pointer items-center justify-center text-ink-muted transition-colors duration-150 hover:text-ink disabled:cursor-not-allowed disabled:text-node-off ${className}`}
    >
      <Icon name={icon} />
    </button>
  );
}
