"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useChat } from "@/lib/chat/useChat";
import { findFile } from "@/lib/courses/catalog";
import { useCourses } from "@/lib/courses/useCourses";
import { useT } from "@/lib/i18n/useLocale";
import { studyStore } from "@/lib/study";
import { useWebSearch } from "@/lib/web/useWebSearch";
import type { Year } from "@/lib/year";
import { Chat } from "./Chat";
import { WebSearch } from "./WebSearch";

const tabs = ["chat", "web"] as const;

type Props = { year: Year; open: boolean; onClose: () => void };

/**
 * Chatbot and web search. It stays mounted while closed, so the conversation and the results are kept.
 * On small screens it sits above the page, like the menu; it never floats over the radio.
 */
export function HelpPanel({ year, open, onClose }: Props) {
  const t = useT();
  const [tab, setTab] = useState<(typeof tabs)[number]>("chat");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const web = useWebSearch();
  const chat = useChat();
  const picked = findFile(useCourses(year).subjects, studyStore.use()[year]);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open) ref.current?.querySelector<HTMLElement>("[data-help-field]")?.focus();
  }, [open, tab]);

  if (!open) return null;
  return (
    <section
      ref={ref}
      id="help"
      aria-label={t.help.heading}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="panel order-first flex h-[min(34rem,62dvh)] flex-col p-3 desk:order-none desk:h-auto desk:min-h-0 desk:flex-1"
    >
      <div className="mb-2.5 flex items-center gap-1">
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`min-h-10 cursor-pointer rounded-lg px-3 text-sm transition-colors duration-150 hover:text-ink ${
              tab === name ? "bg-paper-line font-medium text-ink" : "text-ink-muted"
            }`}
          >
            {t.help.tabs[name]}
          </button>
        ))}
        <button
          type="button"
          aria-label={t.help.close}
          title={t.help.close}
          onClick={onClose}
          className="ml-auto grid size-10 cursor-pointer place-items-center rounded-lg text-ink-muted hover:bg-paper-line hover:text-ink"
        >
          <Icon name="close" />
        </button>
      </div>
      {tab === "chat" ? (
        <Chat
          {...chat}
          context={picked && { subject: picked.subject.name, file: picked.file.title }}
          draft={draft}
          onDraft={setDraft}
        />
      ) : (
        <WebSearch {...web} query={query} onQuery={setQuery} />
      )}
    </section>
  );
}
