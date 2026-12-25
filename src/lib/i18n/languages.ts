/** The languages of the interface and the one rule that picks among them. */
export const languages = [
  { id: 'en', name: 'English', dir: 'ltr' },
  { id: 'de', name: 'Deutsch', dir: 'ltr' },
  { id: 'tr', name: 'Türkçe', dir: 'ltr' },
  // Spain's formats apply to every Spanish-speaking region: the texts are written for Spain.
  { id: 'es', name: 'Español (España)', dir: 'ltr', locale: 'es-ES' },
  { id: 'fr', name: 'Français', dir: 'ltr' },
  { id: 'ar', name: 'العربية', dir: 'rtl' },
] as const satisfies readonly {
  id: string;
  name: string;
  dir: 'ltr' | 'rtl';
  locale?: string;
}[];
export type LanguageId = (typeof languages)[number]['id'];
export const FALLBACK: LanguageId = 'en';

export interface ResolvedLanguage {
  /** The choice in Settings; `null` is Automatic. */
  preference: LanguageId | null;
  language: LanguageId;
  /** For dates and numbers: the user's own variant of the language when the system names one. */
  locale: string;
  dir: 'ltr' | 'rtl';
}
export function languageInfo(id: LanguageId) {
  return languages.find((language) => language.id === id) ?? languages[0];
}
/** A stored preference; anything that is no language of the interface counts as Automatic. */
export function storedLanguage(value: unknown): LanguageId | null {
  return languages.find((language) => language.id === value)?.id ?? null;
}
function match(candidate: unknown): { id: LanguageId; tag: string } | null {
  if (typeof candidate !== 'string') return null;
  try {
    // Some systems write de_DE.
    const locale = new Intl.Locale(candidate.trim().replace(/_/g, '-'));
    const id = storedLanguage(locale.language);
    return id && { id, tag: locale.toString() };
  } catch {
    return null; // Malformed tags such as "C" say nothing about the language.
  }
}
/** `candidates` are the preferred languages of the system, the most important one first. */
export function resolveLanguage(
  preference: unknown,
  candidates: readonly unknown[],
): ResolvedLanguage {
  const chosen = storedLanguage(preference);
  const matches = candidates.map(match).filter((found) => found !== null);
  const language = chosen ?? matches[0]?.id ?? FALLBACK;
  const info = languageInfo(language);
  return {
    preference: chosen,
    language,
    locale:
      'locale' in info ? info.locale : (matches.find(({ id }) => id === language)?.tag ?? language),
    dir: info.dir,
  };
}
