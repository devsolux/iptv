import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Message, MessageKey } from '../../src/lib/i18n/catalog.ts';
import { type Catalog, catalogs, createI18n } from '../../src/lib/i18n/i18n.ts';
import {
  type LanguageId,
  languages,
  resolveLanguage,
  storedLanguage,
} from '../../src/lib/i18n/languages.ts';
import { nativeMessages } from '../../src/lib/i18n/native.ts';
import { createLanguageStore } from '../../src/lib/i18n/store.ts';

const root = new URL('../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const translated = languages.map(({ id }) => id).filter((id) => id !== 'en');
const messages = (id: LanguageId) => Object.entries<Message>(catalogs[id].messages);
const variants = (message: Message) =>
  typeof message === 'string' ? { other: message } : { ...message };
const texts = (id: LanguageId) => [
  ...messages(id).flatMap(([key, message]) =>
    Object.values(variants(message)).map((text) => [key, text] as const),
  ),
  ...Object.entries(catalogs[id].native).map(([key, text]) => [key, text ?? ''] as const),
];
const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort();

test('Automatic takes the first supported language of the system', () => {
  const automatic = (...candidates: unknown[]) => {
    const { preference, language, dir, locale } = resolveLanguage(null, candidates);
    assert.equal(preference, null);
    return [language, dir, locale];
  };
  assert.deepEqual(automatic('it-IT', 'de-AT', 'fr-FR'), ['de', 'ltr', 'de-AT']);
  assert.deepEqual(automatic('es-MX'), ['es', 'ltr', 'es-ES']);
  assert.deepEqual(automatic('ar-EG'), ['ar', 'rtl', 'ar-EG']);
  assert.deepEqual(automatic('AR-arab-eg'), ['ar', 'rtl', 'ar-Arab-EG']);
  assert.deepEqual(automatic('tr_TR'), ['tr', 'ltr', 'tr-TR']);
  assert.deepEqual(automatic('C', '', 'x', '**', null, 7, 'fr'), ['fr', 'ltr', 'fr']);
  assert.deepEqual(automatic('it-IT', 'ja'), ['en', 'ltr', 'en']);
  assert.deepEqual(automatic(), ['en', 'ltr', 'en']);
});

test('a choice in Settings wins, and an invalid one counts as Automatic', () => {
  assert.equal(resolveLanguage('en', ['de-DE']).language, 'en');
  assert.equal(resolveLanguage('en', ['de-DE', 'en-GB']).locale, 'en-GB');
  assert.equal(resolveLanguage('es', ['es-AR']).locale, 'es-ES');
  for (const invalid of ['xx', 'DE', 'de-DE', '', null, undefined, 3, {}]) {
    assert.equal(storedLanguage(invalid), null);
    const { preference, language } = resolveLanguage(invalid, ['tr-TR']);
    assert.deepEqual([preference, language], [null, 'tr']);
  }
});

/** One device: what is stored and preferred outlives each start of the application. */
function device(stored: unknown, system: string[]) {
  const state = { stored, system, saves: [] as unknown[], refuse: false };
  const start = async () => {
    const store = createLanguageStore({
      load: async () => state.stored,
      save: async (language) => {
        state.saves.push(language);
        await new Promise((done) => setTimeout(done, state.saves.length === 1 ? 5 : 0));
        if (state.refuse) throw new Error('disk full');
        state.stored = language;
      },
      languages: async () => state.system,
    });
    await store.getState().start();
    return store;
  };
  return { state, start };
}
const shown = (store: Awaited<ReturnType<ReturnType<typeof device>['start']>>) => {
  const { preference, language } = store.getState().i18n;
  return [preference, language];
};

test('the choice survives a restart, a detected language is never stored', async () => {
  const { state, start } = device(null, ['de-DE']);
  let app = await start();
  assert.deepEqual(shown(app), [null, 'de']);
  assert.deepEqual(state.saves, []);
  await app.getState().choose('en');
  app = await start();
  assert.deepEqual(shown(app), ['en', 'en']);

  await app.getState().choose('fr');
  state.system = ['tr-TR'];
  await app.getState().detect();
  assert.deepEqual(shown(app), ['fr', 'fr']);
  app = await start();
  assert.deepEqual(shown(app), ['fr', 'fr']);
  await app.getState().choose(null);
  assert.deepEqual(shown(app), [null, 'tr']);
  assert.equal(state.stored, null);
  app = await start();
  assert.deepEqual(shown(app), [null, 'tr']);
  state.system = ['ar'];
  await app.getState().detect();
  assert.deepEqual(shown(app), [null, 'ar']);
});

test('an invalid or unreadable setting starts in Automatic', async () => {
  assert.deepEqual(shown(await device('klingon', ['tr-TR']).start()), [null, 'tr']);
  const store = createLanguageStore({
    load: () => Promise.reject(new Error('damaged')),
    save: async () => undefined,
    languages: async () => ['tr-TR'],
  });
  await store.getState().start();
  assert.deepEqual(shown(store), [null, 'tr']);
});

test('a refused save is reported, and the last of several choices is the stored one', async () => {
  const { state, start } = device(null, ['de-DE']);
  const app = await start();
  state.refuse = true;
  await app.getState().choose('ar');
  assert.deepEqual(shown(app), ['ar', 'ar']);
  assert.equal(app.getState().saveFailed, true);
  assert.equal(state.stored, null);
  state.refuse = false;
  await app.getState().choose('ar');
  assert.equal(app.getState().saveFailed, false);
  assert.equal(state.stored, 'ar');

  const quick = device(null, []);
  const other = await quick.start();
  await Promise.all([other.getState().choose('fr'), other.getState().choose('tr')]);
  assert.deepEqual(quick.state.saves, ['fr', 'tr']);
  assert.equal(quick.state.stored, 'tr');
});

test('the six languages keep their identifiers and native names', () => {
  assert.deepEqual(
    languages.map(({ id, name }) => [id, name]),
    [
      ['en', 'English'],
      ['de', 'Deutsch'],
      ['tr', 'Türkçe'],
      ['es', 'Español (España)'],
      ['fr', 'Français'],
      ['ar', 'العربية'],
    ],
  );
});

test('every catalog is complete and agrees with English on placeholders and plurals', () => {
  const english = new Map(messages('en'));
  for (const id of translated) {
    assert.deepEqual(
      messages(id)
        .map(([key]) => key)
        .sort(),
      [...english.keys()].sort(),
      id,
    );
    assert.deepEqual(Object.keys(catalogs[id].native).sort(), [...nativeMessages].sort(), id);
  }
  for (const { id } of languages) {
    const categories = new Intl.PluralRules(id).resolvedOptions().pluralCategories;
    for (const [key, message] of messages(id)) {
      const reference = english.get(key) ?? '';
      assert.equal(typeof message, typeof reference, `${id} ${key}`);
      if (typeof message !== 'string')
        assert.deepEqual(Object.keys(message).sort(), [...categories].sort(), `${id} ${key}`);
      const expected = placeholders(variants(reference).other);
      for (const [category, text] of Object.entries(variants(message))) {
        assert.ok(text.trim(), `${id} ${key}`);
        // "No channel", "one channel" and "two channels" may say the number in words.
        const wanted = ['zero', 'one', 'two'].includes(category)
          ? expected.filter((name) => name !== '{count}' || text.includes(name))
          : expected;
        assert.deepEqual(placeholders(text), wanted, `${id} ${key} ${category}`);
      }
    }
    for (const [key, text] of texts(id)) assert.ok(text.trim(), `${id} ${key}`);
  }
});

test('the translations keep to their form of address', () => {
  const forbidden: Partial<Record<LanguageId, RegExp>> = {
    de: /(?<!\p{L})(Sie|Ihnen|Ihr|Ihre[mnrs]?)(?!\p{L})/u,
    tr: /(?<!\p{L})(siz(e|i|in|den|de|ler)?|(seç|gir|yaz|bas|kullan|kapat|başlat|doldur|dene|ekle)y?[ıiuü]n)(?!\p{L})|[ıiuü]n[ıiuü]z(?!\p{L})/iu,
    es: /(?<!\p{L})(ustedes|usted|vosotros|seleccione|añada|introduzca|pruebe|elija|escriba|compruebe|pulse|cierre)(?!\p{L})/iu,
    fr: /(?<!\p{L})(tu|te|toi|ton|ta|tes)(?!\p{L})/iu,
  };
  for (const [id, pattern] of Object.entries(forbidden))
    for (const [key, text] of texts(id as LanguageId))
      assert.doesNotMatch(text, pattern, `${id} ${key}`);
});

test('the core errors are the ones in the Rust sources', () => {
  const directory = 'src-tauri/crates/iptv-core/src/';
  const found = new Set<string>();
  const literal = /"((?:[^"\\]|\\[\s\S])*)"/g;
  const add = (source: string) => {
    for (const [, text = ''] of source.matchAll(literal))
      found.add(text.replace(/\\\r?\n\s*/g, '').replace(/\\(.)/g, '$1'));
  };
  for (const file of readdirSync(new URL(directory, root))) {
    const source = read(directory + file).split('#[cfg(test)]')[0] ?? '';
    for (const [attribute] of source.matchAll(/#\[error\(\s*"(?:[^"\\]|\\[\s\S])*"/g))
      add(attribute);
    for (const { index } of source.matchAll(/Error::Invalid\(/g)) {
      // The argument ends at the bracket that closes it, outside of a literal.
      const rest = source.slice(index + 'Error::Invalid('.length);
      let depth = 1;
      let end = 0;
      for (const [part] of rest.matchAll(/"(?:[^"\\]|\\[\s\S])*"|[^"]/g)) {
        if (part === '(') depth += 1;
        if (part === ')') depth -= 1;
        if (!depth) break;
        end += part.length;
      }
      add(rest.slice(0, end));
    }
  }
  found.delete('{0}');
  assert.deepEqual([...found].sort(), [...nativeMessages].sort());
});

function sources(directory: string): string[] {
  return readdirSync(new URL(directory, root), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? sources(`${directory}${entry.name}/`)
      : /\.tsx?$/.test(entry.name)
        ? [directory + entry.name]
        : [],
  );
}
test('the interface uses every key, and no text of its own', () => {
  const files = sources('src/').filter((path) => !path.startsWith('src/lib/i18n/'));
  const used = new Set(
    files.flatMap((path) =>
      [...read(path).matchAll(/'([a-z]+\.\w+)'/g)].map(([, key]) => key ?? ''),
    ),
  );
  const keys = messages('en').map(([key]) => key);
  // The labels of the menu bar are sent as a whole (src/store/language.ts).
  assert.deepEqual(
    keys.filter((key) => !used.has(key) && !key.startsWith('menu.')),
    [],
  );
  const own = files
    .filter((path) => path.endsWith('.tsx'))
    .flatMap((path) => {
      const source = read(path).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      const attributes = source.matchAll(/\b(?:aria-label|title|alt|label|hint|add)="([^"]*)"/g);
      const children = source.matchAll(/(?<=[^=]>)[^<>{}()=;]*\p{L}{2}[^<>{}()=;]*(?=[<{])/gu);
      return [...[...attributes].map((match) => match[1] ?? ''), ...[...children].map(String)];
    })
    .map((text) => text.trim())
    .filter((text) => text && !['IPTV', 'TV'].includes(text));
  assert.deepEqual(own, []);
});

test('a missing translation falls back to English for that message only', () => {
  const { 'nav.guide': _, 'channels.count': __, ...rest } = catalogs.ar.messages;
  const incomplete: Record<LanguageId, Catalog> = {
    ...catalogs,
    ar: { messages: rest, native: {} },
  };
  const i18n = createI18n(resolveLanguage('ar', ['de-DE']), incomplete);
  // The isolate keeps the English text readable within the Arabic page.
  assert.equal(i18n.t('nav.guide'), '\u2066TV guide\u2069');
  assert.match(i18n.t('channels.count', { count: 2 }), /^\u2066.+ channels in your library\u2069$/);
  assert.equal(
    i18n.text({ native: 'The operation was cancelled.' }),
    '\u2066The operation was cancelled.\u2069',
  );
  assert.equal(i18n.t('nav.sources'), 'المصادر');
  assert.deepEqual([i18n.preference, i18n.language, i18n.dir], ['ar', 'ar', 'rtl']);
});

test('plurals, numbers and values follow the language', () => {
  const of = (id: LanguageId, ...system: string[]) => createI18n(resolveLanguage(id, system));
  const count = (i18n: ReturnType<typeof of>, value: number) =>
    i18n.t('countries.count', { count: value });
  assert.equal(count(of('en'), 1), '1 channel');
  assert.equal(count(of('en'), 50_000), '50,000 channels');
  assert.equal(count(of('de'), 50_000), '50.000 Sender');
  assert.equal(count(of('fr'), 0), '0 chaîne');
  assert.equal(count(of('es'), 1_000_000), '1.000.000 de canales');
  assert.deepEqual(
    [0, 1, 2, 3, 11, 100].map((value) => count(of('ar', 'ar-MA'), value)),
    ['لا توجد قنوات', 'قناة واحدة', 'قناتان', '3 قنوات', '11 قناة', '100 قناة'],
  );
  assert.equal(count(of('ar', 'ar-EG'), 3), '٣ قنوات');
  // Values keep their own direction inside a sentence of the other one.
  assert.equal(of('en').t('channels.play', { name: 'BBC One' }), 'Play BBC One');
  assert.equal(of('en').t('channels.play', { name: 'العربية' }), 'Play \u2068العربية\u2069');
  assert.equal(of('ar').t('channels.play', { name: 'BBC (HD)' }), 'تشغيل \u2068BBC (HD)\u2069');
  assert.match(of('en').t('org.categoriesHint'), /categories\/\{id\}\.m3u$/);
  assert.equal(of('en').t('channels.play', { name: '$& {name}' }), 'Play $& {name}');
  // An error that no catalog knows stays as the core wrote it.
  assert.equal(of('de').text({ native: 'Something new.' }), 'Something new.');
  assert.equal(of('tr').country('DE'), 'Almanya');
  assert.equal(of('de').country('??'), '??');
  assert.equal(of('de').languageName('deu', 'German'), 'Deutsch');
  assert.equal(of('de').languageName('zzz', 'Unknown'), 'Unknown');
  const unknown = 'not.a.key' as MessageKey;
  assert.equal(of('de').t(unknown), 'not.a.key');
});
