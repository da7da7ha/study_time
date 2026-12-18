"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/useLocale";
import { useMusic } from "@/lib/music/MusicProvider";
import { clock } from "@/lib/timer/clock";

/** Follows the audio element by itself, so the rest of the radio is not drawn again all the time. */
export function SeekBar() {
  const t = useT();
  const { audioRef, track } = useMusic();
  const [time, setTime] = useState(0);
  const [length, setLength] = useState<number | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const update = () => {
      setTime(audio.currentTime);
      setLength(Number.isFinite(audio.duration) ? audio.duration : null);
    };
    update();
    const events = ["timeupdate", "durationchange", "emptied", "seeking"];
    events.forEach((name) => audio.addEventListener(name, update));
    return () => events.forEach((name) => audio.removeEventListener(name, update));
  }, [audioRef]);

  const total = length ?? track?.duration ?? 0;
  return (
    <div className="ml-1 flex min-w-0 flex-1 items-center gap-1.5 text-xs text-ink-muted tabular-nums">
      <span>{clock(time * 1000)}</span>
      <input
        type="range"
        min={0}
        max={Math.max(1, Math.floor(total))}
        step={1}
        value={Math.min(time, total)}
        disabled={!track || length === null}
        aria-label={t.music.seek}
        aria-valuetext={`${clock(time * 1000)} / ${clock(total * 1000)}`}
        onChange={(e) => {
          if (audioRef.current) audioRef.current.currentTime = e.target.valueAsNumber;
        }}
        className="h-8 min-w-0 flex-1 cursor-pointer accent-ink-muted disabled:cursor-default"
      />
      <span>{clock(total * 1000)}</span>
    </div>
  );
}
