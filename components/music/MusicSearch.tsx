"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { readInput } from "@/lib/music/playlist";
import type { SearchResult } from "@/lib/music/search";
import type { Track } from "@/lib/music/useMusic";
import type { Search } from "@/lib/music/useSearch";
import { cleanQuery, MAX_QUERY } from "@/lib/query";

type Props = {
  search: Search;
  playingId: string | undefined;
  autoFocus: boolean;
  onSearch: (query: string) => void;
  onPlayTracks: (tracks: readonly Track[], index: number, expiresAt?: number) => void;
  onPlayPlaylist: (id: string) => void;
  /** Called once something plays, where the whole search should go away. */
  onPlayed?: () => void;
};

/** One field for words to search and for YouTube links. Nothing happens before Enter. */
export function MusicSearch({ search, playingId, autoFocus, onSearch, onPlayTracks, onPlayPlaylist, onPlayed }: Props) {
  const t = useT();
  const [text, setText] = useState("");
  const [listOpen, setListOpen] = useState(true);
  const [problem, setProblem] = useState<"badLink" | "badQuery" | null>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const results = search.status === "done" ? search.results : [];

  const submit = () => {
    setProblem(null);
    const input = readInput(text);
    if (input.kind === "playlist" || input.kind === "video") {
      if (input.kind === "playlist") onPlayPlaylist(input.id);
      else onPlayTracks([{ id: input.id, title: "" }], 0);
      setText("");
      setListOpen(false);
      onPlayed?.();
    } else if (input.kind === "badLink") {
      setProblem("badLink");
    } else if (!cleanQuery(text)) {
      setProblem("badQuery");
    } else {
      setListOpen(true);
      onSearch(text);
    }
  };

  const playResult = (index: number) => {
    if (search.status !== "done") return;
    onPlayTracks(results, index, search.expiresAt);
    // The list folds, so the timer stays the main thing on the screen.
    setListOpen(false);
    toggleRef.current?.focus();
    onPlayed?.();
  };

  const message =
    problem === "badLink"
      ? t.music.badLink
      : problem === "badQuery"
        ? t.music.searchErrors.badQuery
        : search.status === "loading"
          ? t.music.searching
          : search.status === "error"
            ? t.music.searchErrors[search.error]
            : search.status === "done"
              ? results.length > 0
                ? format(t.music.found, { count: results.length })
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
          maxLength={2 * MAX_QUERY}
          autoFocus={autoFocus}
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
        {results.length > 0 && (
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
      {listOpen && results.length > 0 && (
        <ul aria-label={t.music.results} className="max-h-[min(11rem,27dvh)] overflow-y-auto">
          {results.map((result, i) => (
            <Result key={result.id} result={result} playing={result.id === playingId} onPlay={() => playResult(i)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Result({ result, playing, onPlay }: { result: SearchResult; playing: boolean; onPlay: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onPlay}
        aria-current={playing || undefined}
        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1 text-left hover:bg-paper-line ${playing ? "bg-paper-line" : ""}`}
      >
        <span className="h-12 w-16 shrink-0 overflow-hidden rounded bg-paper-line">
          {result.thumbnail && (
            // Loaded straight from YouTube: next/image would keep a copy on our server.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={result.thumbnail} alt="" width={64} height={48} loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm leading-tight wrap-anywhere">{result.title}</span>
          <span className="block truncate text-xs text-ink-muted">{result.channel}</span>
        </span>
      </button>
    </li>
  );
}
