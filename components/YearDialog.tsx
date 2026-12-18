"use client";

import { useEffect, useRef } from "react";
import { useT } from "@/lib/i18n/useLocale";
import { pauseMusic } from "@/lib/music/useMusic";
import { YearChoice } from "./YearChoice";

type Props = { open: boolean; onClose: () => void };

export function YearDialog({ open, onClose }: Props) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // The dialog covers the YouTube player, which must not play while hidden.
      pauseMusic();
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="year-dialog-heading"
      onClose={onClose}
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl border border-paper-line bg-paper p-6 text-ink backdrop:bg-ink/40 sm:p-8"
    >
      <div className="flex flex-col items-center gap-6">
        <YearChoice headingId="year-dialog-heading" onChosen={onClose} />
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 cursor-pointer rounded-full px-4 text-ink-muted underline-offset-4 hover:text-ink hover:underline"
        >
          {t.year.cancel}
        </button>
      </div>
    </dialog>
  );
}
