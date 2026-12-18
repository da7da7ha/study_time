"use client";

import { useCallback, useRef, useState } from "react";
import type { ChatContext, ChatError, ChatMessage } from "./chat";

export type ChatStatus = "idle" | "waiting" | "writing";

/** The conversation lives in memory only: it is gone when the page is closed. */
export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [error, setError] = useState<ChatError | "cut" | null>(null);
  const request = useRef<AbortController | null>(null);

  const send = useCallback(
    async (question: string, context: ChatContext | null) => {
      request.current?.abort();
      const current = new AbortController();
      request.current = current;
      const asked: ChatMessage[] = [...messages, { role: "user", content: question }];
      setMessages(asked);
      setError(null);
      setStatus("waiting");
      let answer = "";
      let problem: ChatError | "cut" | null = null;
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: asked, context }),
          signal: current.signal,
        });
        if (response.ok && response.body) {
          const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
          for (let part = await reader.read(); !part.done; part = await reader.read()) {
            if (current.signal.aborted) return;
            answer += part.value;
            setStatus("writing");
            setMessages([...asked, { role: "assistant", content: answer }]);
          }
          if (!answer) problem = "unavailable";
        } else {
          problem = ((await response.json()) as { error: ChatError }).error;
        }
      } catch {
        problem = answer ? "cut" : "unavailable";
      }
      if (current.signal.aborted) return;
      // Without an answer the question goes back to the field, so it is not part of the conversation.
      if (!answer) setMessages(messages);
      setError(problem);
      setStatus("idle");
      return answer !== "";
    },
    [messages],
  );

  const stop = useCallback(() => {
    request.current?.abort();
    setStatus("idle");
  }, []);

  const clear = useCallback(() => {
    request.current?.abort();
    setMessages([]);
    setError(null);
    setStatus("idle");
  }, []);

  return { messages, status, error, send, stop, clear };
}
