"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { createStore } from "@/lib/storage";
import { afterFailure, step, type Queue } from "./queue";
import type { Track } from "./search";
import type { StationId } from "./stations";
import { useMediaSession } from "./useMediaSession";

export type Phase = "off" | "loading" | "playing" | "paused" | "error";

type MusicQueue = Queue<Track> & { station: StationId | null };

export type Music = {
  audioRef: RefObject<HTMLAudioElement | null>;
  track: Track | null;
  station: StationId | null;
  phase: Phase;
  /** A broken track was just skipped. */
  skipped: boolean;
  volume: number;
  hasNext: boolean;
  playTracks: (tracks: readonly Track[], index: number, station: StationId | null) => void;
  resume: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
  stop: () => void;
  setVolume: (value: number) => void;
};

const LOADING_LIMIT_MS = 20_000;
const SKIPPED_NOTE_MS = 6000;

const volumeStore = createStore<number>(
  "study_time.volume",
  (raw) => (typeof raw === "number" && raw >= 0 && raw <= 100 ? raw : null),
  50,
);

const MusicContext = createContext<Music | null>(null);

export function useMusic(): Music {
  const music = useContext(MusicContext);
  if (!music) throw new Error("useMusic needs MusicProvider");
  return music;
}

/** Holds the one audio element. It is always mounted, so the music goes on while pages and panels change. */
export function MusicProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [queue, setQueue] = useState<MusicQueue | null>(null);
  const [phase, setPhase] = useState<Phase>("off");
  const [skipped, setSkipped] = useState(false);
  const [volume, setVolumeState] = useState(() => volumeStore.get());
  const failures = useRef(0);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume / 100;
  }, [volume]);

  const resume = useCallback(() => {
    const audio = audioRef.current;
    if (!audio?.src) return;
    // After an error the element needs a fresh start.
    if (audio.error) audio.load();
    setPhase("loading");
    audio.play().catch((error: unknown) => {
      // The browser wants a click first. Broken tracks are handled by the error event.
      if (error instanceof DOMException && error.name === "NotAllowedError") setPhase("paused");
    });
  }, []);

  const load = useCallback(
    (next: MusicQueue) => {
      const audio = audioRef.current;
      if (!audio) return;
      setQueue(next);
      audio.src = next.tracks[next.index].audio;
      resume();
    },
    [resume],
  );

  const playTracks = useCallback<Music["playTracks"]>(
    (tracks, index, station) => {
      failures.current = 0;
      setSkipped(false);
      if (tracks[index]) load({ tracks, index, station });
    },
    [load],
  );

  const pause = useCallback(() => {
    audioRef.current?.pause();
    setPhase((now) => (now === "off" ? now : "paused"));
  }, []);

  const move = useCallback(
    (by: 1 | -1) => {
      const next = queue && step(queue, by);
      if (next) playTracks(next.tracks, next.index, queue.station);
    },
    [playTracks, queue],
  );
  const next = useCallback(() => move(1), [move]);
  const previous = useCallback(() => move(-1), [move]);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    audio?.pause();
    audio?.removeAttribute("src");
    audio?.load();
    setQueue(null);
    setSkipped(false);
    setPhase("off");
  }, []);

  const setVolume = useCallback((value: number) => {
    setVolumeState(value);
    volumeStore.set(value);
  }, []);

  const onEnded = () => {
    setSkipped(false);
    const following = queue && step(queue, 1);
    if (following) load({ ...following, station: queue.station });
    else setPhase("paused");
  };

  const onBroken = useCallback(() => {
    if (!queue) return;
    failures.current++;
    const following = afterFailure(queue, failures.current);
    if (following) {
      setSkipped(true);
      load({ ...following, station: queue.station });
    } else {
      audioRef.current?.pause();
      setSkipped(false);
      setPhase("error");
    }
  }, [load, queue]);

  // A lost connection can hang without any error.
  useEffect(() => {
    if (phase !== "loading") return;
    const id = window.setTimeout(onBroken, LOADING_LIMIT_MS);
    return () => window.clearTimeout(id);
  }, [onBroken, phase]);

  useEffect(() => {
    if (!skipped || phase !== "playing") return;
    const id = window.setTimeout(() => setSkipped(false), SKIPPED_NOTE_MS);
    return () => window.clearTimeout(id);
  }, [phase, skipped]);

  const track = queue?.tracks[queue.index] ?? null;
  useMediaSession({ audioRef, track, playing: phase === "playing" || phase === "loading", resume, pause, next, previous });

  const music = useMemo<Music>(
    () => ({
      audioRef,
      track,
      station: queue?.station ?? null,
      phase,
      skipped,
      volume,
      hasNext: queue !== null && step(queue, 1) !== null,
      playTracks,
      resume,
      pause,
      next,
      previous,
      stop,
      setVolume,
    }),
    [next, pause, phase, playTracks, previous, queue, resume, setVolume, skipped, stop, track, volume],
  );

  return (
    <MusicContext value={music}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => {
          failures.current = 0;
          setPhase("playing");
        }}
        onWaiting={() => setPhase("loading")}
        // Also when the browser or a headset pauses it. At the end of a track, onEnded decides.
        onPause={(e) => {
          if (!e.currentTarget.ended) setPhase((now) => (now === "playing" || now === "loading" ? "paused" : now));
        }}
        onEnded={onEnded}
        onError={onBroken}
      />
    </MusicContext>
  );
}
