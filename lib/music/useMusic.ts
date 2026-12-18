"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createStore } from "@/lib/storage";
import { stepIndex } from "./playlist";
import { createPlayer, PlayerState, type Media, type YouTubePlayer } from "./youtube";

export type Phase = "off" | "loading" | "playing" | "paused" | "error";

export type Track = { id: string; title: string };

/** What the radio is set to: a pasted playlist, or a list of videos played one after the other. */
type Source =
  | { kind: "playlist"; id: string }
  | { kind: "queue"; tracks: readonly Track[]; index: number; expiresAt: number };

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
  const [source, setSourceState] = useState<Source | null>(null);
  // The player's events arrive outside React, and need the latest value.
  const sourceRef = useRef(source);
  const [volume, setVolumeState] = useState(() => volumeStore.get());
  const [phase, setPhase] = useState<Phase>("off");

  const screenRef = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer | null>(null);
  const ready = useRef(false);
  const wantsPlay = useRef(false);
  // Videos refused in a row, to stop when none of the list can play.
  const refused = useRef(0);
  // Goes up each time a player is started or removed, so late answers from an old one are ignored.
  const run = useRef(0);

  const setSource = useCallback((next: Source) => {
    sourceRef.current = next;
    setSourceState(next);
  }, []);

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
    async (media: Media, onEnd?: () => void, onRefused?: () => void) => {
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
          media,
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
                refused.current = 0;
                setPhase("playing");
              } else if (data === PlayerState.ended && onEnd) {
                onEnd();
              } else if (data === PlayerState.paused || data === PlayerState.ended) {
                setPhase("paused");
              } else if (data === PlayerState.buffering && wantsPlay.current) {
                setPhase("loading");
              }
            },
            onError: () => {
              if (isOld()) return;
              if (onRefused) onRefused();
              else setPhase("error");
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

  /** Plays one track of the list. The same player goes on, so the next song needs no new click. */
  const playTrack = useCallback(
    (queue: Extract<Source, { kind: "queue" }>) => {
      // YouTube's data must not be used after it expires.
      if (Date.now() >= queue.expiresAt) return stop();
      const current = () => sourceRef.current as Extract<Source, { kind: "queue" }>;
      const next = () => {
        const { tracks, index } = current();
        advance.current({ ...current(), index: stepIndex(tracks.length, index, 1) });
      };
      const { id } = queue.tracks[queue.index];
      const sameList = ready.current && sourceRef.current?.kind === "queue";
      setSource(queue);
      if (sameList) {
        wantsPlay.current = true;
        setPhase("loading");
        player.current?.loadVideoById(id);
        return;
      }
      void start({ kind: "video", id }, next, () => {
        refused.current++;
        if (refused.current < current().tracks.length) next();
        else setPhase("error");
      });
    },
    [setSource, start, stop],
  );
  const advance = useRef(playTrack);

  const playTracks = useCallback(
    (tracks: readonly Track[], index: number, expiresAt = Infinity) => {
      refused.current = 0;
      playTrack({ kind: "queue", tracks, index, expiresAt });
    },
    [playTrack],
  );

  const playPlaylist = useCallback(
    (id: string) => {
      setSource({ kind: "playlist", id });
      void start({ kind: "playlist", id });
    },
    [setSource, start],
  );

  const play = useCallback(() => {
    const now = sourceRef.current;
    if (now?.kind === "queue") playTracks(now.tracks, now.index, now.expiresAt);
    else if (now) playPlaylist(now.id);
  }, [playPlaylist, playTracks]);

  const toggle = useCallback(() => {
    if (phase === "playing" || phase === "loading") {
      pause();
    } else if (phase === "paused") {
      wantsPlay.current = true;
      setPhase("loading");
      if (ready.current) player.current?.playVideo();
    } else {
      play();
    }
  }, [phase, pause, play]);

  /** Previous or next in whatever is playing: results or a pasted playlist. */
  const step = useCallback(
    (by: 1 | -1) => {
      const now = sourceRef.current;
      if (now?.kind === "queue") {
        playTracks(now.tracks, stepIndex(now.tracks.length, now.index, by), now.expiresAt);
      } else if (now && ready.current) {
        if (by === 1) player.current?.nextVideo();
        else player.current?.previousVideo();
      }
    },
    [playTracks],
  );

  const setVolume = useCallback((value: number) => {
    setVolumeState(value);
    volumeStore.set(value);
    if (ready.current) player.current?.setVolume(value);
  }, []);

  return {
    screenRef,
    track: source?.kind === "queue" ? source.tracks[source.index] : null,
    canPlay: source !== null,
    phase,
    volume,
    playTracks,
    playPlaylist,
    toggle,
    step,
    stop,
    setVolume,
  };
}
