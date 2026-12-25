import { useMemo } from 'react';
import type { IptvOrgCatalog } from '../lib/contracts';
import type { I18n } from '../lib/i18n/i18n';
import {
  appendCode,
  codeList,
  DEFAULT_API_BASE,
  DEFAULT_PLAYLIST_BASE,
  type IptvOrgFormValues,
  officialPlaylistPath,
  officialPlaylists,
  parseAliases,
} from '../lib/iptv-org';
import { useI18n } from '../store/language';

interface Option {
  code: string;
  name: string;
}
/** The lists of iptv-org with the names the platform knows in the language of the interface. */
function pickers(catalog: IptvOrgCatalog | null, { country, languageName, locale }: I18n) {
  const byName = new Intl.Collator(locale);
  const sorted = <T extends Option>(options: T[]) =>
    options.sort((a, b) => byName.compare(a.name, b.name));
  return {
    countries: sorted(
      (catalog?.countries ?? []).map(({ code, name, flag }) => {
        const own = country(code);
        return { code, flag, name: own === code ? name : own };
      }),
    ).map(({ code, flag, name }) => ({ code, name: `${flag} ${name}`.trim() })),
    languages: sorted(
      (catalog?.languages ?? []).map(({ code, name }) => ({
        code,
        name: languageName(code, name),
      })),
    ),
  };
}
function CodeField({
  id,
  label,
  add,
  hint,
  placeholder,
  value,
  options,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  /** The name of the list that adds a code. */
  add?: string;
  hint: string;
  placeholder: string;
  value: string;
  options: Option[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const lookup = new Map(options.map((option) => [option.code.toLowerCase(), option.name]));
  const codes = codeList(value);
  return (
    <label htmlFor={id}>
      {label} <span className="optional">{hint}</span>
      <div className="code-field">
        <input
          className="text-field"
          data-focus
          id={id}
          dir="ltr"
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={2048}
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
        />
        {options.length > 0 && (
          <select
            data-focus
            aria-label={add}
            value=""
            disabled={disabled}
            onChange={(event) => {
              if (event.target.value) onChange(appendCode(value, event.target.value));
            }}
          >
            <option value="">{t('org.pick')}</option>
            {options.map((option) => (
              <option key={option.code} value={option.code}>
                {option.code} · {option.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {codes.length > 0 && lookup.size > 0 && (
        <span className="resolved">
          {codes.map((code) => lookup.get(code.toLowerCase()) ?? code).join(' · ')}
        </span>
      )}
    </label>
  );
}
function Toggle({
  name,
  label,
  checked,
  disabled,
  onChange,
}: {
  name: string;
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="checkbox-label">
      <input
        data-focus
        name={name}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

export function IptvOrgFields({
  values,
  onChange,
  disabled,
  catalog,
  catalogState,
}: {
  values: IptvOrgFormValues;
  onChange: (values: IptvOrgFormValues) => void;
  disabled: boolean;
  catalog: IptvOrgCatalog | null;
  catalogState: 'idle' | 'loading' | 'ready' | 'failed';
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const set = <K extends keyof IptvOrgFormValues>(key: K, value: IptvOrgFormValues[K]) =>
    onChange({ ...values, [key]: value });
  const { countries, languages } = useMemo(() => pickers(catalog, i18n), [catalog, i18n]);
  const categories: Option[] = catalog?.categories.map((c) => ({ code: c.id, name: c.name })) ?? [];
  const regions: Option[] = catalog?.regions ?? [];
  const aliases = parseAliases(values.aliases) ?? {};
  const playlists = officialPlaylists(values).map((pick) => ({
    pick,
    path: officialPlaylistPath(pick.kind, pick.code, aliases),
  }));
  const valid = playlists.flatMap(({ path }) => path ?? []);
  const invalid = playlists.filter(({ path }) => path === null).map(({ pick }) => pick.code);
  const catalogueMode = values.method === 'catalogue';
  return (
    <>
      <label htmlFor="iptv-org-method">
        {t('org.method')}
        <select
          data-focus
          id="iptv-org-method"
          className="full"
          value={values.method}
          disabled={disabled}
          onChange={(event) => set('method', event.target.value as IptvOrgFormValues['method'])}
        >
          <option value="playlist">{t('org.methodPlaylist')}</option>
          <option value="catalogue">{t('org.methodCatalogue')}</option>
        </select>
      </label>
      <p className="field-help">{t(catalogueMode ? 'org.catalogueHelp' : 'org.playlistHelp')}</p>
      {catalogState === 'loading' && <p className="field-help">{t('org.listsLoading')}</p>}
      {catalogState === 'failed' && <p className="field-help">{t('org.listsFailed')}</p>}
      <CodeField
        id="iptv-org-countries"
        label={t('nav.countries')}
        add={t('org.countriesAdd')}
        hint={t(catalogueMode ? 'org.countriesHintRequired' : 'org.countriesHint')}
        placeholder="DE, TR, US"
        value={values.countries}
        options={countries}
        disabled={disabled}
        onChange={(value) => set('countries', value)}
      />
      {catalogueMode && (
        <>
          <label htmlFor="iptv-org-mode">
            {t('org.mode')}
            <select
              data-focus
              id="iptv-org-mode"
              className="full"
              value={values.mode}
              disabled={disabled}
              onChange={(event) => set('mode', event.target.value as IptvOrgFormValues['mode'])}
            >
              <option value="coverage-strict">{t('org.modeStrict')}</option>
              <option value="coverage-with-regions">{t('org.modeRegions')}</option>
              <option value="origin">{t('org.modeOrigin')}</option>
            </select>
          </label>
          <div className="toggle-group">
            <Toggle
              name="org-international"
              label={t('org.international')}
              checked={values.includeInternational}
              disabled={disabled}
              onChange={(value) => set('includeInternational', value)}
            />
          </div>
        </>
      )}
      <CodeField
        id="iptv-org-categories"
        label={t('org.categories')}
        add={t('org.categoriesAdd')}
        hint={t(catalogueMode ? 'org.categoriesHintAny' : 'org.categoriesHint')}
        placeholder="news, sports"
        value={values.categories}
        options={categories}
        disabled={disabled}
        onChange={(value) => set('categories', value)}
      />
      <CodeField
        id="iptv-org-languages"
        label={t('org.languages')}
        add={t('org.languagesAdd')}
        hint={t(catalogueMode ? 'org.languagesHintCodes' : 'org.languagesHint')}
        placeholder="deu, tur, eng"
        value={values.languages}
        options={languages}
        disabled={disabled}
        onChange={(value) => set('languages', value)}
      />
      {!catalogueMode && (
        <>
          <CodeField
            id="iptv-org-regions"
            label={t('org.regions')}
            add={t('org.regionsAdd')}
            hint={t('org.regionsHint')}
            placeholder="EUR, MENA"
            value={values.regions}
            options={regions}
            disabled={disabled}
            onChange={(value) => set('regions', value)}
          />
          <CodeField
            id="iptv-org-subdivisions"
            label={t('org.subdivisions')}
            hint={t('org.subdivisionsHint')}
            placeholder="DE-NW"
            value={values.subdivisions}
            options={[]}
            disabled={disabled}
            onChange={(value) => set('subdivisions', value)}
          />
          <CodeField
            id="iptv-org-cities"
            label={t('org.cities')}
            hint={t('org.citiesHint')}
            placeholder="USNYC"
            value={values.cities}
            options={[]}
            disabled={disabled}
            onChange={(value) => set('cities', value)}
          />
          <CodeField
            id="iptv-org-sources"
            label={t('org.files')}
            hint={t('org.filesHint')}
            placeholder="us_pluto"
            value={values.sources}
            options={[]}
            disabled={disabled}
            onChange={(value) => set('sources', value)}
          />
          <label htmlFor="iptv-org-master">
            {t('org.master')} <span className="optional">{t('org.masterHint')}</span>
            <select
              data-focus
              id="iptv-org-master"
              className="full"
              value={values.master}
              disabled={disabled}
              onChange={(event) => set('master', event.target.value as IptvOrgFormValues['master'])}
            >
              <option value="">{t('org.masterNone')}</option>
              <option value="master">{t('org.masterAll')}</option>
              <option value="index-country">{t('org.masterCountry')}</option>
              <option value="index-category">{t('org.masterCategory')}</option>
              <option value="index-language">{t('org.masterLanguage')}</option>
            </select>
          </label>
          <p className="field-help" aria-live="polite">
            {valid.length > 0 && t('org.playlists', { list: valid.join(' · ') })}{' '}
            {invalid.length > 0 && t('org.playlistsInvalid', { list: invalid.join(' · ') })}
            {!playlists.length && t('org.noPlaylists')}
          </p>
        </>
      )}
      <div className="toggle-group">
        <Toggle
          name="org-geo"
          label={t('org.excludeGeo')}
          checked={values.excludeGeoBlockedLabel}
          disabled={disabled}
          onChange={(value) => set('excludeGeoBlockedLabel', value)}
        />
        <Toggle
          name="org-not247"
          label={t('org.excludeNot247')}
          checked={values.excludeNot247Label}
          disabled={disabled}
          onChange={(value) => set('excludeNot247Label', value)}
        />
      </div>
      <p className="field-help">
        {t(catalogueMode ? 'org.labelsCatalogue' : 'org.labelsPlaylist')}
      </p>
      {catalogueMode && (
        <>
          <div className="toggle-group">
            <Toggle
              name="org-nsfw"
              label={t('org.excludeAdult')}
              checked={values.excludeNsfw}
              disabled={disabled}
              onChange={(value) => set('excludeNsfw', value)}
            />
            <Toggle
              name="org-blocked"
              label={t('org.excludeBlocked')}
              checked={values.excludeBlocked}
              disabled={disabled}
              onChange={(value) => set('excludeBlocked', value)}
            />
            <Toggle
              name="org-closed"
              label={t('org.excludeClosed')}
              checked={values.excludeClosed}
              disabled={disabled}
              onChange={(value) => set('excludeClosed', value)}
            />
            <Toggle
              name="org-alternatives"
              label={t('org.alternatives')}
              checked={values.includeEveryAlternativeStream}
              disabled={disabled}
              onChange={(value) => set('includeEveryAlternativeStream', value)}
            />
            <Toggle
              name="org-vlc"
              label={t('org.hints')}
              checked={values.emitVlcHttpOptions}
              disabled={disabled}
              onChange={(value) => set('emitVlcHttpOptions', value)}
            />
          </div>
          <label htmlFor="iptv-org-group">
            {t('org.group')}
            <select
              data-focus
              id="iptv-org-group"
              className="full"
              value={values.groupBy}
              disabled={disabled}
              onChange={(event) =>
                set('groupBy', event.target.value as IptvOrgFormValues['groupBy'])
              }
            >
              <option value="country-category">{t('org.groupBoth')}</option>
              <option value="country">{t('org.groupCountry')}</option>
              <option value="category">{t('org.groupCategory')}</option>
            </select>
          </label>
          <label htmlFor="iptv-org-refresh">
            {t('org.hours')} <span className="optional">{t('org.hoursHint')}</span>
            <input
              className="text-field"
              data-focus
              id="iptv-org-refresh"
              type="number"
              inputMode="numeric"
              min={1}
              max={168}
              value={values.refreshHours}
              disabled={disabled}
              onChange={(event) => set('refreshHours', event.target.value)}
            />
          </label>
        </>
      )}
      <label htmlFor="iptv-org-aliases">
        {t('org.aliases')} <span className="optional">{t('org.aliasesHint')}</span>
        <textarea
          className="text-field"
          dir="ltr"
          data-focus
          id="iptv-org-aliases"
          rows={2}
          maxLength={2048}
          value={values.aliases}
          disabled={disabled}
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(event) => set('aliases', event.target.value)}
        />
      </label>
      <label htmlFor="iptv-org-api">
        {t('org.api')}{' '}
        <span className="optional">{t('org.baseHint', { url: DEFAULT_API_BASE })}</span>
        <input
          className="text-field"
          dir="ltr"
          data-focus
          id="iptv-org-api"
          type="url"
          value={values.apiBase}
          placeholder={DEFAULT_API_BASE}
          maxLength={512}
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          onChange={(event) => set('apiBase', event.target.value)}
        />
      </label>
      <label htmlFor="iptv-org-playlists">
        {t('org.playlistBase')}{' '}
        <span className="optional">{t('org.baseHint', { url: DEFAULT_PLAYLIST_BASE })}</span>
        <input
          className="text-field"
          dir="ltr"
          data-focus
          id="iptv-org-playlists"
          type="url"
          value={values.playlistBase}
          placeholder={DEFAULT_PLAYLIST_BASE}
          maxLength={512}
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          onChange={(event) => set('playlistBase', event.target.value)}
        />
      </label>
    </>
  );
}
