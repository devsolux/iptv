import { useEffect, useState } from 'react';
import { dpadScope, readingKey } from '../hooks/useDpadScope';
import { api, errorMessage } from '../lib/bridge';
import type { Source } from '../lib/contracts';
import type { Text } from '../lib/i18n/catalog';
import { useI18n } from '../store/language';
import { useUiStore } from '../store/ui';
import { Empty } from './Feedback';
import { Icon } from './Icon';
import { focusPageStart } from './Shell';

/** Filters that find nothing are something else than a library without channels. */
export function useFiltered() {
  return useUiStore((s) => Boolean(s.search || s.sourceId || s.group || s.country));
}
export function NoMatches() {
  const { t } = useI18n();
  return (
    <Empty title={t('filters.noMatch')} icon="search">
      <p>{t('filters.noMatchHint')}</p>
      <button
        type="button"
        id="clear-filters"
        data-focus
        className="button primary"
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && readingKey(event) !== 'ArrowLeft') return;
          event.preventDefault();
          focusPageStart();
        }}
        onClick={() => {
          const ui = useUiStore.getState();
          ui.setSource(null);
          ui.setGroup(null);
          ui.setCountry(null);
          ui.setSearch('');
          focusPageStart();
        }}
      >
        {t('filters.clear')}
      </button>
    </Empty>
  );
}
export function Filters({ onEnterContent }: { onEnterContent: () => void }) {
  const { t, text, country: countryName } = useI18n();
  const search = useUiStore((s) => s.search);
  const sourceId = useUiStore((s) => s.sourceId);
  const group = useUiStore((s) => s.group);
  const country = useUiStore((s) => s.country);
  const epoch = useUiStore((s) => s.catalogueEpoch);
  const [sources, setSources] = useState<Source[]>([]);
  const [groups, setGroups] = useState<string[]>([]);
  const [error, setError] = useState<Text | null>(null);
  const enterContent = () => {
    const clear = document.getElementById('clear-filters');
    if (clear) clear.focus();
    else onEnterContent();
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: epoch is a refresh trigger, not a value the effect reads.
  useEffect(() => {
    let active = true;
    void Promise.all([api.sources(), api.groups(sourceId)])
      .then(([sources, groups]) => {
        if (active) {
          setSources(sources);
          setGroups(groups);
          setError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) setError(errorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [sourceId, epoch]);
  return (
    <section
      className="filter-panel"
      aria-label={t('filters.label')}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          enterContent();
          return;
        }
        dpadScope(event);
        if (
          !event.defaultPrevented &&
          readingKey(event) === 'ArrowRight' &&
          !(event.target instanceof HTMLInputElement)
        ) {
          event.preventDefault();
          enterContent();
        }
        if (
          !event.defaultPrevented &&
          event.key === 'ArrowUp' &&
          event.target instanceof HTMLInputElement
        ) {
          document.getElementById('page-actions')?.querySelector<HTMLElement>('button')?.focus();
          event.preventDefault();
        }
      }}
    >
      <div className="filters">
        <label className="search-field">
          <Icon name="search" size={18} />
          <span className="sr-only">{t('filters.search')}</span>
          <input
            id="page-focus-start"
            data-focus
            type="search"
            maxLength={256}
            placeholder={t('filters.searchPlaceholder')}
            value={search}
            onChange={(e) => useUiStore.getState().setSearch(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <label className="select-field">
          <span className="sr-only">{t('filters.source')}</span>
          <select
            data-focus
            aria-label={t('filters.source')}
            value={sourceId ?? ''}
            onChange={(e) => useUiStore.getState().setSource(e.target.value || null)}
          >
            <option value="">{t('filters.allSources')}</option>
            {sources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.name}
              </option>
            ))}
          </select>
        </label>
        <label className="select-field">
          <span className="sr-only">{t('filters.group')}</span>
          <select
            data-focus
            aria-label={t('filters.group')}
            value={group ?? ''}
            onChange={(e) => useUiStore.getState().setGroup(e.target.value || null)}
          >
            <option value="">{t('filters.allGroups')}</option>
            {groups.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {country && (
          <button
            type="button"
            data-focus
            className="filter-chip"
            onClick={() => useUiStore.getState().setCountry(null)}
          >
            {countryName(country)} <Icon name="close" size={15} />
          </button>
        )}
      </div>
      {error && (
        <p className="inline-error" role="alert">
          {text(error)}
        </p>
      )}
    </section>
  );
}
