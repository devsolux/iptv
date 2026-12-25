import { useStore } from 'zustand';
import { api } from '../lib/bridge';
import type { MessageKey } from '../lib/i18n/catalog';
import { en } from '../lib/i18n/en';
import { createLanguageStore } from '../lib/i18n/store';

export const languageStore = createLanguageStore({
  load: api.language,
  save: api.setLanguage,
  languages: async () => {
    const system = await api.systemLanguages().catch(() => []);
    if (system.length) return system;
    return navigator.languages?.length ? navigator.languages : [navigator.language];
  },
});
export const useI18n = () => useStore(languageStore, (state) => state.i18n);

const menuKeys = (Object.keys(en.messages) as MessageKey[]).filter((key) =>
  key.startsWith('menu.'),
);

/** Resolves once the language is known, so that the first screen already appears in it. */
export function startLanguage(): Promise<void> {
  let shown: string | null = null;
  const show = () => {
    const { language, dir, t } = languageStore.getState().i18n;
    if (shown === language) return;
    shown = language;
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
    // The menu bar is no part of the page; without the translation it stays as it is.
    void api
      .setMenuLabels(Object.fromEntries(menuKeys.map((key) => [String(en.messages[key]), t(key)])))
      .catch(() => undefined);
  };
  languageStore.subscribe(show);
  const detect = () => {
    if (document.visibilityState === 'visible') void languageStore.getState().detect();
  };
  // Not every system reports a new language, so it is also read when the user comes back.
  window.addEventListener('languagechange', detect);
  window.addEventListener('focus', detect);
  document.addEventListener('visibilitychange', detect);
  return languageStore.getState().start().then(show);
}
