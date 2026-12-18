"use client";

import { useEffect, type RefObject } from "react";
import type { Track } from "./search";

type Controls = {
  audioRef: RefObject<HTMLAudioElement | null>;
  track: Track | null;
  playing: boolean;
  resume: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
};

/** The track on the lock screen, and the media keys of the keyboard. */
export function useMediaSession({ audioRef, track, playing, resume, pause, next, previous }: Controls) {
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = track
      ? new MediaMetadata({
          title: track.title,
          artist: track.artist,
          artwork: track.image ? [{ src: track.image, sizes: "200x200" }] : [],
        })
      : null;
  }, [track]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = !track ? "none" : playing ? "playing" : "paused";
  }, [playing, track]);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) return;
    const seek = ({ seekTime }: MediaSessionActionDetails) => {
      if (audioRef.current && seekTime !== undefined) audioRef.current.currentTime = seekTime;
    };
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", resume],
      ["pause", pause],
      ["nexttrack", next],
      ["previoustrack", previous],
      ["seekto", seek],
    ];
    const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // This browser does not know the action.
      }
    };
    handlers.forEach(([action, handler]) => set(action, handler));
    return () => handlers.forEach(([action]) => set(action, null));
  }, [audioRef, next, pause, previous, resume, track]);
}
