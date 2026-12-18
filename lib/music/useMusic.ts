"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { stations, type Station, type StationId } from "@/data/playlists";
import { createStore } from "@/lib/storage";
import { createPlayer, PlayerState, type YouTubePlayer } from "./youtube";

export type Phase = "off" | "loading" | "playing" | "paused" | "error";

const stationStore = createStore<StationId | null>(
  "study_time.station",
  (raw) => stations.find((s) => s.id === raw)?.id ?? null,
  null,
);

const volumeStore = createStore<number>(
  "study_time.volume",
  (raw) => (typeof raw === "number" && raw >= 0 && raw <= 100 ? raw : null),
  50,
);

let pauseCurrent: (() => void) | null = null;

/** Lets other parts of the page pause the music, for example before covering the player. */
export function pauseMusic() {
  pauseCurrent?.();
}

export function useMusic() {
  // Read once, not synced: each tab has its own player, and must show what that one is doing.
  const [stationId, setStationId] = useState(() => stationStore.get());
  const [volume, setVolumeState] = useState(() => volumeStore.get());
  const station = stations.find((s) => s.id === stationId) ?? null;
  const [phase, setPhase] = useState<Phase>("off");

  const screenRef = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer | null>(null);
  const ready = useRef(false);
  const wantsPlay = useRef(false);
  // Goes up each time a player is started or removed, so late answers from an old one are ignored.
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current++;
    wantsPlay.current = false;
    ready.current = false;
    player.current?.destroy();
    player.current = null;
    screenRef.current?.replaceChildren();
    setPhase("off");
  }, []);

  const pause = useCallback(() => {
    wantsPlay.current = false;
    if (ready.current) player.current?.pauseVideo();
    setPhase((p) => (p === "playing" || p === "loading" ? "paused" : p));
  }, []);

  useEffect(() => {
    pauseCurrent = pause;
    return () => {
      pauseCurrent = null;
      stop();
    };
  }, [pause, stop]);

  const start = useCallback(
    async (playlistId: string) => {
      stop();
      const container = screenRef.current;
      if (!container) return;
      const id = run.current;
      const isOld = () => id !== run.current;
      wantsPlay.current = true;
      setPhase("loading");
      try {
        const created = await createPlayer(
          container,
          playlistId,
          {
            onReady: () => {
              if (isOld()) return;
              ready.current = true;
              player.current?.setVolume(volumeStore.get());
              if (wantsPlay.current) player.current?.playVideo();
            },
            onStateChange: ({ data }) => {
              if (isOld()) return;
              if (data === PlayerState.playing) {
                wantsPlay.current = true;
                setPhase("playing");
              } else if (data === PlayerState.paused || data === PlayerState.ended) {
                setPhase("paused");
              } else if (data === PlayerState.buffering && wantsPlay.current) {
                setPhase("loading");
              }
            },
            onError: () => {
              if (!isOld()) setPhase("error");
            },
            onAutoplayBlocked: () => {
              if (!isOld()) setPhase("paused");
            },
          },
          isOld,
        );
        if (created) player.current = created;
      } catch {
        if (!isOld()) setPhase("error");
      }
    },
    [stop],
  );

  const pick = useCallback(
    (next: Station) => {
      setStationId(next.id);
      stationStore.set(next.id);
      if (next.playlistId) void start(next.playlistId);
      else stop();
    },
    [start, stop],
  );

  const toggle = useCallback(() => {
    if (!station?.playlistId) return;
    if (phase === "playing" || phase === "loading") {
      pause();
    } else if (phase === "paused") {
      wantsPlay.current = true;
      setPhase("loading");
      if (ready.current) player.current?.playVideo();
    } else {
      void start(station.playlistId);
    }
  }, [station, phase, pause, start]);

  const setVolume = useCallback((value: number) => {
    setVolumeState(value);
    volumeStore.set(value);
    if (ready.current) player.current?.setVolume(value);
  }, []);

  return { screenRef, station, phase, volume, pick, toggle, stop, setVolume };
}
