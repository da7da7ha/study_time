"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { useSearch } from "@/lib/music/useSearch";
import { useMusic } from "@/lib/music/useMusic";
import { PLAYER_SIZE } from "@/lib/music/youtube";
import { MusicSearch } from "./MusicSearch";
import { StationDial } from "./StationDial";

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
  const { screenRef, station, track, phase, volume } = music;
  const { search, run } = useSearch();
  // The search has its own button where the radio is docked or in the corner, to leave room for the timer.
  const [searchOpen, setSearchOpen] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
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

  const closeSearch = () => {
    setSearchOpen(false);
    searchButton.current?.focus();
  };

  const close = () => {
    music.stop();
    onOpenChange(false);
    document.getElementById("radio-opener")?.focus();
  };

  const on = phase === "playing" || phase === "loading";
  const name = station ? t.music.names[station.id] : track?.title || t.music.link;
  const status =
    phase === "off" ? "" : phase === "error" ? t.music.error : format(t.music.status[phase], { name });

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby="radio-heading"
      data-radio={inline ? "inline" : "open"}
      className="radio z-10 border-t-2 border-paper-line bg-paper px-3 pt-3 pb-1 desk:rounded-[14px] desk:border-2"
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
          <div className="min-w-0 flex-1">
            <StationDial current={station} onPick={opened(music.pickStation)} />
          </div>
        </div>
        <p role="status" title={status} className="mt-1.5 min-h-5 truncate text-sm text-ink-muted">
          {status}
        </p>
        <div className="flex items-center">
          <IconButton label={t.music.previous} onClick={() => opened(music.step)(-1)} icon="previous" />
          <IconButton label={on ? t.music.pause : t.music.play} onClick={opened(music.toggle)} disabled={!music.canPlay} icon={on ? "pause" : "play"} />
          <IconButton label={t.music.next} onClick={() => opened(music.step)(1)} icon="next" />
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={volume}
            aria-label={t.music.volume}
            onChange={(e) => music.setVolume(e.target.valueAsNumber)}
            className="mx-2 h-11 min-w-0 flex-1 cursor-pointer accent-ink-muted"
          />
          {!inline && (
            <IconButton
              ref={searchButton}
              label={t.music.search}
              expanded={searchOpen}
              onClick={() => setSearchOpen((isOpen) => !isOpen)}
              icon="search"
            />
          )}
          <IconButton label={t.music.close} onClick={close} icon="close" />
        </div>
        {(inline || searchOpen) && (
          <MusicSearch
            search={search}
            playingId={track?.id}
            autoFocus={!inline}
            onSearch={(query) => void run(query)}
            onPlayTracks={opened(music.playTracks)}
            onPlayPlaylist={opened(music.playPlaylist)}
            onPlayed={inline ? undefined : closeSearch}
          />
        )}
      </div>
    </section>
  );
}

type IconButtonProps = {
  ref?: Ref<HTMLButtonElement>;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  expanded?: boolean;
  icon: IconName;
};

function IconButton({ ref, label, onClick, disabled, expanded, icon }: IconButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={expanded}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center text-ink-muted transition-colors duration-150 hover:text-ink disabled:cursor-not-allowed disabled:text-node-off"
    >
      <Icon name={icon} />
    </button>
  );
}
