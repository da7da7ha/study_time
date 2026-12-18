"use client";

import { useEffect, useRef } from "react";
import { MAX_QUESTION, type ChatContext } from "@/lib/chat/chat";
import type { useChat } from "@/lib/chat/useChat";
import { format } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/useLocale";
import { ChatText } from "./ChatText";

type Props = ReturnType<typeof useChat> & { context: ChatContext | null; draft: string; onDraft: (draft: string) => void };

const button = "min-h-11 shrink-0 cursor-pointer rounded-lg border border-node-off px-3 text-sm transition-colors duration-150 hover:border-ink-muted hover:bg-paper-line";

export function Chat({ messages, status, error, send, stop, clear, context, draft, onDraft }: Props) {
  const t = useT();
  const listRef = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const busy = status !== "idle";

  // Follows the answer, unless the student scrolled up to read.
  useEffect(() => {
    if (listRef.current && atEnd.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, status]);

  const submit = async () => {
    const question = draft.trim();
    if (!question || busy) return;
    atEnd.current = true;
    onDraft("");
    if ((await send(question, context)) === false) onDraft(question);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={listRef}
        onScroll={({ currentTarget: e }) => {
          atEnd.current = e.scrollHeight - e.scrollTop - e.clientHeight < 40;
        }}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2 text-sm"
      >
        {messages.length === 0 && <p className="text-ink-muted">{t.chat.intro}</p>}
        {messages.map((message, i) =>
          message.role === "user" ? (
            <div key={i} className="ml-8 self-end rounded-xl bg-paper-line px-3 py-2 whitespace-pre-line wrap-anywhere">
              <span className="sr-only">{t.chat.you} </span>
              {message.content}
            </div>
          ) : (
            <div key={i}>
              <span className="sr-only">{t.chat.bot} </span>
              <ChatText text={message.content} />
            </div>
          ),
        )}
      </div>
      <p role="status" className={`text-sm text-ink-muted ${busy || error ? "py-1.5" : ""}`}>
        {status === "waiting" ? t.chat.waiting : status === "writing" ? t.chat.writing : error ? t.chat.errors[error] : ""}
      </p>
      {context && (
        <p className="truncate pb-1.5 text-xs text-ink-muted" title={`${context.subject} · ${context.file}`}>
          {format(t.chat.about, { file: context.file })}
        </p>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <textarea
          data-help-field
          value={draft}
          rows={1}
          maxLength={MAX_QUESTION}
          aria-label={t.chat.hint}
          placeholder={t.chat.hint}
          onChange={(e) => onDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            void submit();
          }}
          className="field-sizing-content max-h-28 min-h-11 min-w-0 flex-1 resize-none rounded-lg border border-node-off bg-paper px-3 py-2 text-base placeholder:text-sm placeholder:text-ink-muted hover:border-ink-muted"
        />
        {busy ? (
          <button type="button" onClick={stop} className={button}>{t.chat.stop}</button>
        ) : (
          <button type="submit" className={button}>{t.chat.send}</button>
        )}
      </form>
      <div className="mt-1.5 flex min-h-8 items-center justify-between gap-2 text-xs text-ink-muted">
        <p>{t.chat.warning}</p>
        {messages.length > 0 && (
          <button type="button" onClick={clear} className="min-h-8 shrink-0 cursor-pointer underline underline-offset-2 hover:text-ink">
            {t.chat.clear}
          </button>
        )}
      </div>
    </div>
  );
}
