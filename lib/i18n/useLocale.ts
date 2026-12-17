"use client";

import { createStore } from "@/lib/storage";
import { defaultLocale, isLocale, messages, type Locale, type Messages } from "./messages";

const localeStore = createStore<Locale>("study_time.locale", (raw) => (isLocale(raw) ? raw : null), defaultLocale);

export const setLocale = localeStore.set;
export const useLocale = localeStore.use;

export function useT(): Messages {
  return messages[useLocale()];
}
