"use client";

import { useEffect, useState } from "react";
import { sessionsStore } from "@/lib/sessions";
import { countToday } from "./rings";

export function useSessionsToday(): number {
  const sessions = sessionsStore.use();
  const [now, setNow] = useState(() => Date.now());

  // Keeps the count right when the page stays open past midnight.
  useEffect(() => {
    const update = () => setNow(Date.now());
    const id = window.setInterval(update, 30_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // A session can end between two updates of `now`.
  return countToday(sessions, Math.max(now, sessions.at(-1)?.endedAt ?? 0));
}
