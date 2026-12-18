"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { useMusic } from "@/lib/music/MusicProvider";
import type { Track } from "@/lib/music/search";
import { useSearch } from "@/lib/music/useSearch";
import { cleanQuery, MAX_QUERY } from "@/lib/query";

/** Search and results. Jamendo is only asked on Enter, never while typing. */
export function MusicPicker({ onPicked }: { onPicked: () => void }) {
  const t = useT();
  const { track, playTracks } = useMusic();
  const { search, run } = useSearch();
  const [text, setText] = useState("");
  const [badQuery, setBadQuery] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const tracks = search.status === "done" ? search.tracks : [];

  const submit = () => {
    const query = cleanQuery(text);
    setBadQuery(!query);
    if (!query) return;
    setListOpen(true);
    void run(query);
  };

  const playResult = (index: number) => {
    playTracks(tracks, index);
    onPicked();
    // The list folds, so the timer stays the main thing on the screen.
    setListOpen(false);
    toggleRef.current?.focus();
  };

  const message = badQuery
    ? t.music.searchErrors.badQuery
    : search.status === "loading"
      ? t.music.searching
      : search.status === "error"
        ? t.music.searchErrors[search.error]
        : search.status === "done"
          ? tracks.length > 0
            ? format(t.music.found, { count: tracks.length })
            : t.music.noResults
          : "";

  return (
    <div className="pb-2">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          type="search"
          value={text}
          maxLength={MAX_QUERY}
          aria-label={t.music.searchHint}
          placeholder={t.music.searchHint}
          enterKeyHint="search"
          onChange={(e) => setText(e.target.value)}
          className="min-h-11 w-full rounded-lg border border-node-off bg-paper px-3 text-base placeholder:text-sm placeholder:text-ink-muted hover:border-ink-muted"
        />
      </form>
      <div className="flex items-center justify-between gap-2">
        <p role="status" className={`text-sm text-ink-muted ${message ? "py-1.5" : ""}`}>
          {message}
        </p>
        {tracks.length > 0 && (
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={listOpen}
            onClick={() => setListOpen((open) => !open)}
            className="flex min-h-9 shrink-0 cursor-pointer items-center gap-1 text-sm text-ink-muted hover:text-ink"
          >
            {t.music.results}
            <Icon name="chevron" className={`size-4 ${listOpen ? "rotate-90" : ""}`} />
          </button>
        )}
      </div>
      {listOpen && tracks.length > 0 && (
        <ul aria-label={t.music.results} className="radio-results max-h-[min(11rem,20dvh)] overflow-y-auto">
          {tracks.map((result, i) => (
            <Result key={result.id} track={result} playing={result.id === track?.id} onPlay={() => playResult(i)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Result({ track, playing, onPlay }: { track: Track; playing: boolean; onPlay: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onPlay}
        aria-current={playing || undefined}
        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1 text-left hover:bg-paper-line ${playing ? "bg-paper-line" : ""}`}
      >
        <span className="size-10 shrink-0 overflow-hidden rounded bg-node-off">
          {track.image && (
            // Loaded straight from Jamendo: next/image would keep a copy on our server.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={track.image} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm leading-tight wrap-anywhere">{track.title}</span>
          <span className="block truncate text-xs text-ink-muted">{track.artist}</span>
        </span>
      </button>
    </li>
  );
}
