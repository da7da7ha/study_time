"use client";

import { useT } from "@/lib/i18n/useLocale";
import { clampMinutes, limits, settingsStore } from "@/lib/settings";

const fields = [
  { key: "focusMin", label: "focus" },
  { key: "shortBreakMin", label: "shortBreak" },
  { key: "longBreakMin", label: "longBreak" },
] as const;

export function TimerSettings() {
  const t = useT();
  const settings = settingsStore.use();

  return (
    <details className="w-full max-w-md rounded-xl border-2 border-paper-line">
      <summary className="min-h-11 cursor-pointer px-4 py-3 font-medium">{t.settings.heading}</summary>
      <div className="flex flex-col gap-4 border-t border-paper-line px-4 py-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 desk:grid-cols-1">
          {fields.map(({ key, label }) => (
            <label key={key} className="flex flex-col gap-1 text-sm text-ink-muted">
              {t.settings[label]}
              <input
                // Remount when the saved value changes, so the box shows the clamped value.
                key={settings[key]}
                type="number"
                inputMode="numeric"
                min={limits[key].min}
                max={limits[key].max}
                defaultValue={settings[key]}
                onBlur={(e) => {
                  const typed = e.currentTarget.valueAsNumber;
                  const value = Number.isNaN(typed) ? settings[key] : clampMinutes(key, typed);
                  e.currentTarget.value = String(value);
                  if (value !== settings[key]) settingsStore.set({ ...settingsStore.get(), [key]: value });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                className="min-h-11 rounded-lg border border-paper-line bg-paper px-3 text-base text-ink tabular-nums hover:border-ink-muted"
              />
            </label>
          ))}
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={settings.chime}
            onChange={(e) => settingsStore.set({ ...settingsStore.get(), chime: e.target.checked })}
            className="size-5 cursor-pointer accent-moss"
          />
          {t.settings.chime}
        </label>
        <p className="text-sm text-ink-muted">{t.settings.nextSessionNote}</p>
      </div>
    </details>
  );
}
