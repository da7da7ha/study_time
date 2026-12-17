"use client";

import { useSyncExternalStore } from "react";

export type Store<T> = {
  get: () => T;
  set: (value: T) => void;
  use: () => T;
};

/**
 * A value kept in localStorage as JSON, shared by every component that reads
 * it and synced across tabs. Falls back to memory when storage is blocked.
 */
export function createStore<T>(key: string, parse: (raw: unknown) => T | null, fallback: T): Store<T> {
  const listeners = new Set<() => void>();
  let memory: T | null = null;
  let cachedRaw: string | null | undefined;
  let cachedValue: T = fallback;

  function get(): T {
    let raw: string | null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      return memory ?? fallback;
    }
    // Same string, same object: useSyncExternalStore needs a stable snapshot.
    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;
    let parsed: T | null = null;
    if (raw !== null) {
      try {
        parsed = parse(JSON.parse(raw));
      } catch {
        parsed = null;
      }
    }
    cachedValue = parsed ?? memory ?? fallback;
    return cachedValue;
  }

  function set(value: T) {
    memory = value;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Blocked storage: the value lasts until reload.
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  return {
    get,
    set,
    use: () => useSyncExternalStore(subscribe, get, () => fallback),
  };
}

const noopSubscribe = () => () => {};

/** False during the server render and hydration, true after. */
export function useIsClient(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
