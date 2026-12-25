import { ar } from './ar.ts';
import type { Message, MessageKey, Params, Text } from './catalog.ts';
import { de } from './de.ts';
import { en } from './en.ts';
import { es } from './es.ts';
import { fr } from './fr.ts';
import { FALLBACK, type LanguageId, type ResolvedLanguage } from './languages.ts';
import { tr } from './tr.ts';

/** A catalog as it is read: a text may be missing, then the English one is shown. */
export interface Catalog {
  readonly messages: Readonly<Record<string, Message | undefined>>;
  readonly native: Readonly<Record<string, string | undefined>>;
}
export const catalogs: Readonly<Record<LanguageId, Catalog>> = { en, de, tr, es, fr, ar };

const RTL_TEXT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

/** Keeps formatters: the guide formats a hundred times for each key press. */
function memo<T>(): (key: string, create: () => T) => T {
  const cache = new Map<string, T>();
  return (key, create) => {
    let value = cache.get(key);
    if (value === undefined) {
      value = create();
      cache.set(key, value);
    }
    return value;
  };
}

export interface I18n extends ResolvedLanguage {
  t: (key: MessageKey, params?: Params) => string;
  text: (text: Text) => string;
  number: (value: number, options?: Intl.NumberFormatOptions) => string;
  date: (seconds: number, options: Intl.DateTimeFormatOptions) => string;
  /** The name of a two-letter country code. */
  country: (code: string) => string;
  /** The name of a language code, or `fallback` when the platform does not know it. */
  languageName: (code: string, fallback: string) => string;
}
export function createI18n(
  resolved: ResolvedLanguage,
  available: Readonly<Record<LanguageId, Catalog>> = catalogs,
): I18n {
  const { language, locale, dir } = resolved;
  const rules = memo<Intl.PluralRules>();
  const numbers = memo<Intl.NumberFormat>();
  const dates = memo<Intl.DateTimeFormat>();
  const names = memo<Intl.DisplayNames>();
  const number = (value: number, options: Intl.NumberFormatOptions = {}) =>
    numbers(JSON.stringify(options), () => new Intl.NumberFormat(locale, options)).format(value);
  // Names, addresses and codes keep their own direction inside a sentence of the other one.
  const isolate = (value: string) =>
    dir === 'rtl' || RTL_TEXT.test(value) ? `\u2068${value}\u2069` : value;
  const displayName = (type: 'region' | 'language', code: string, fallback: string) => {
    try {
      const name = names(type, () => new Intl.DisplayNames([locale, language], { type })).of(code);
      return name && name.toLowerCase() !== code.toLowerCase() ? name : fallback;
    } catch {
      return fallback;
    }
  };
  // An English message keeps its direction, or its full stop would move to the wrong end.
  const english = (text: string) => (resolved.dir === 'rtl' ? `\u2066${text}\u2069` : text);
  const t = (key: MessageKey, params: Params = {}) => {
    const own = available[language].messages[key];
    const message = own ?? available[FALLBACK].messages[key] ?? key;
    const source = own === undefined ? FALLBACK : language;
    const category = rules(source, () => new Intl.PluralRules(source)).select(Number(params.count));
    const text = typeof message === 'string' ? message : (message[category] ?? message.other);
    const complete = text.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
      const value = params[name];
      if (value === undefined) return placeholder; // For example countries/{code}.m3u.
      return typeof value === 'number' ? number(value) : isolate(value);
    });
    return own === undefined ? english(complete) : complete;
  };
  return {
    ...resolved,
    t,
    text: (text) =>
      'key' in text
        ? t(text.key, text.params)
        : (available[language].native[text.native] ?? english(text.native)),
    number,
    date: (seconds, options) => {
      const time = new Date(seconds * 1000);
      // A formatter keeps the time zone it was created in.
      const key = `${time.getTimezoneOffset()}${JSON.stringify(options)}`;
      return dates(key, () => new Intl.DateTimeFormat(locale, options)).format(time);
    },
    country: (code) => displayName('region', code.toUpperCase(), code),
    languageName: (code, fallback) => displayName('language', code, fallback),
  };
}
