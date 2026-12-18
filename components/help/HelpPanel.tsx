"use client";

import { useEffect, useReducer, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Icon } from "@/components/Icon";
import { useTimerContext } from "@/components/TimerProvider";
import { useChat } from "@/lib/chat/useChat";
import { findFile } from "@/lib/courses/catalog";
import { useCourses } from "@/lib/courses/useCourses";
import { helpOpen, LARGE, nextFocus } from "@/lib/help/panel";
import { usePlacement } from "@/lib/help/usePlacement";
import { useT } from "@/lib/i18n/useLocale";
import { pauseMusic } from "@/lib/music/useMusic";
import { studyStore } from "@/lib/study";
import { clock } from "@/lib/timer/clock";
import { useWebSearch } from "@/lib/web/useWebSearch";
import type { Year } from "@/lib/year";
import { Chat } from "./Chat";
import { WebSearch } from "./WebSearch";

const tabs = ["chat", "web"] as const;

const FOCUSABLE = 'a[href], button:not(:disabled), input, textarea, [tabindex="0"]';

type Props = { year: Year | null; layout: string };

/**
 * The floating button and its panel: chatbot and web search. It lives in the root layout (through AppShell)
 * and stays mounted while closed, so the conversation is kept. It is placed around the radio, never over it.
 */
export function HelpPanel({ year, layout }: Props) {
  const t = useT();
  const { remainingMs } = useTimerContext();
  const [open, send] = useReducer(helpOpen, false);
  const [tab, setTab] = useState<(typeof tabs)[number]>("chat");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const web = useWebSearch();
  const chat = useChat();
  const { subjects } = useCourses(year);
  const choice = studyStore.use();
  const picked = findFile(subjects, year ? choice[year] : undefined);
  const placement = usePlacement(layout);
  const panelRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const shift = open ? (placement?.shift ?? 0) : 0;
  const covers = open && placement?.covers === true;

  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>("[data-help-field]")?.focus({ preventScroll: true });
  }, [open, tab]);

  useEffect(() => {
    document.documentElement.style.setProperty("--help-shift", `${shift}px`);
  }, [shift]);

  useEffect(() => {
    // Music must not play from a player that cannot be seen.
    if (covers) pauseMusic();
  }, [covers]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const dialogOpen = document.querySelector("dialog[open]") !== null;
      send({ type: "escape", dialogOpen });
      if (!dialogOpen) buttonRef.current?.focus();
    };
    const onPress = ({ target }: PointerEvent) => {
      if (!(target instanceof Element)) return;
      const on = target.closest("#help") ? "help" : target.closest(".radio") ? "radio" : target.closest("header, dialog") ? "bar" : "page";
      send({ type: "press", large: window.innerWidth >= LARGE, on });
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  const close = () => {
    send({ type: "close" });
    buttonRef.current?.focus();
  };

  const keepFocus = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== "Tab") return;
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const next = nextFocus(all.length, all.indexOf(document.activeElement as HTMLElement), e.shiftKey);
    if (next === null) return;
    e.preventDefault();
    all[next].focus();
  };

  if (!placement) return null;
  return (
    <>
      <button
        ref={buttonRef}
        id="help-opener"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t.help.open}
        title={t.help.open}
        onClick={() => send({ type: "open" })}
        style={placement.button}
        className={`fixed z-20 grid cursor-pointer place-items-center rounded-full bg-moss text-paper transition-[background-color,opacity] duration-150 hover:bg-ink ${
          open ? "pointer-events-none opacity-0" : ""
        }`}
      >
        <Icon name="help" className="size-7" />
      </button>
      <section
        ref={panelRef}
        id="help"
        role="dialog"
        aria-label={t.help.heading}
        inert={!open}
        data-open={open || undefined}
        onKeyDown={keepFocus}
        style={placement.panel}
        className="help fixed z-20 flex flex-col overflow-hidden bg-paper p-3 md:rounded-[14px] md:border-2 md:border-node-off"
      >
        <div className="mb-2.5 flex items-center gap-1">
          {tabs.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
              className={`min-h-11 cursor-pointer rounded-lg px-3 text-sm whitespace-nowrap transition-colors duration-150 hover:text-ink ${
                tab === name ? "bg-paper-line font-medium text-ink" : "text-ink-muted"
              }`}
            >
              {t.help.tabs[name]}
            </button>
          ))}
          <span className="ml-auto text-sm font-medium tabular-nums">
            <span className="sr-only">{t.timer.heading} </span>
            {clock(remainingMs)}
          </span>
          <button
            type="button"
            aria-label={t.help.close}
            title={t.help.close}
            onClick={close}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-muted hover:bg-paper-line hover:text-ink"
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
    </>
  );
}
