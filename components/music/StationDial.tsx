"use client";

import { stations, type Station } from "@/data/playlists";
import { useT } from "@/lib/i18n/useLocale";
import { PLAYER_SIZE } from "@/lib/music/youtube";

const ROW = PLAYER_SIZE / stations.length;

type Props = { current: Station | null; onPick: (station: Station) => void };

export function StationDial({ current, onPick }: Props) {
  const t = useT();
  const index = stations.findIndex((s) => s.id === current?.id);

  return (
    <div role="group" aria-label={t.music.stations} className="relative border-l border-node-off">
      {index >= 0 && (
        <span
          aria-hidden="true"
          data-testid="needle"
          className="absolute top-0 -left-px h-[3px] w-4 bg-accent transition-transform duration-300 ease-out"
          style={{ transform: `translateY(${index * ROW + ROW / 2 - 1.5}px)` }}
        />
      )}
      {stations.map((station) => {
        const active = station.id === current?.id;
        return (
          <button
            key={station.id}
            type="button"
            aria-pressed={active}
            onClick={() => onPick(station)}
            style={{ height: ROW }}
            className={`flex w-full cursor-pointer items-center gap-2 text-left text-sm transition-colors duration-150 hover:text-ink ${
              active ? "font-medium text-ink" : "text-ink-muted"
            }`}
          >
            <span aria-hidden="true" className={`h-px w-2 ${active ? "" : "bg-node-off"}`} />
            <span className="truncate pl-2">{t.music.names[station.id]}</span>
            {!station.playlistId && <span className="sr-only">({t.music.comingSoon})</span>}
          </button>
        );
      })}
    </div>
  );
}
