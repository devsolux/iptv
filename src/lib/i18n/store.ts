import { createStore } from 'zustand/vanilla';
import { createI18n, type I18n } from './i18n.ts';
import { type LanguageId, resolveLanguage, storedLanguage } from './languages.ts';

/** Where the choice is kept and what the system prefers. */
export interface LanguagePlatform {
  load: () => Promise<unknown>;
  save: (language: LanguageId | null) => Promise<void>;
  /** The preferred languages, the most important one first. */
  languages: () => Promise<readonly string[]>;
}
export interface LanguageState {
  i18n: I18n;
  /** The last choice applies, but could not be stored. */
  saveFailed: boolean;
  /** Reads the stored choice; an unreadable one counts as Automatic. */
  start: () => Promise<void>;
  /** Reads the languages of the system again. */
  detect: () => Promise<void>;
  /** Applies a choice at once and stores it; `null` returns to Automatic. */
  choose: (language: LanguageId | null) => Promise<void>;
}
export function createLanguageStore(platform: LanguagePlatform) {
  let preference: LanguageId | null = null;
  let candidates: readonly string[] = [];
  let choices = 0;
  let saved: Promise<unknown> = Promise.resolve();
  return createStore<LanguageState>((set, get) => {
    const apply = () => {
      const next = resolveLanguage(preference, candidates);
      const { i18n } = get();
      if (
        next.preference !== i18n.preference ||
        next.language !== i18n.language ||
        next.locale !== i18n.locale
      )
        set({ i18n: createI18n(next) });
    };
    const detect = async () => {
      try {
        candidates = await platform.languages();
      } catch {
        /* The list that is known already still applies. */
      }
      apply();
    };
    return {
      i18n: createI18n(resolveLanguage(null, [])),
      saveFailed: false,
      start: async () => {
        const stored = platform.load().catch(() => null);
        preference = storedLanguage(await stored);
        await detect();
      },
      detect,
      choose: async (language) => {
        const choice = ++choices;
        preference = language;
        if (language) apply();
        else await detect();
        // One after the other: the last choice has to be the one that stays stored.
        const save = saved.then(() => platform.save(language));
        saved = save.catch(() => undefined);
        const failed = await save.then(
          () => false,
          () => true,
        );
        if (choice === choices) set({ saveFailed: failed });
      },
    };
  });
}
