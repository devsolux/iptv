import { useVirtualizer } from '@tanstack/react-virtual';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Empty, ErrorNotice, Loading } from '../components/Feedback';
import { Flag } from '../components/Flag';
import { Icon } from '../components/Icon';
import { focusNavigation, focusPageStart } from '../components/Shell';
import { useColumns } from '../hooks/useColumns';
import { useDpadFocus } from '../hooks/useDpadFocus';
import { readingKey } from '../hooks/useDpadScope';
import { useScrollbarSpace } from '../hooks/useScrollbarSpace';
import { api, errorMessage } from '../lib/bridge';
import type { Text } from '../lib/i18n/catalog';
import { useI18n } from '../store/language';
import { useUiStore } from '../store/ui';

export default function CountriesPage() {
  const { t, locale, country: countryName } = useI18n();
  const sourceId = useUiStore((s) => s.sourceId);
  const epoch = useUiStore((s) => s.catalogueEpoch);
  const [countries, setCountries] = useState<Awaited<ReturnType<typeof api.countries>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Text | null>(null);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const viewport = useRef<HTMLElement>(null);
  const columns = useColumns(viewport, 240, 240);
  useScrollbarSpace(viewport);
  const visible = useMemo(
    () =>
      countries.filter(
        (country) =>
          // Turkish has two letters i, whose lower case depends on the language.
          countryName(country.code)
            .toLocaleLowerCase(locale)
            .includes(search.toLocaleLowerCase(locale)) ||
          country.code.toLowerCase().includes(search.toLowerCase()),
      ),
    [countries, countryName, locale, search],
  );
  const virtual = useVirtualizer({
    count: Math.ceil(visible.length / columns),
    getScrollElement: () => viewport.current,
    estimateSize: () => 86,
    overscan: 2,
  });
  const focus = useDpadFocus({
    container: viewport,
    count: visible.length,
    columns,
    scrollTo: (index) => virtual.scrollToIndex(Math.floor(index / columns)),
    request: () => undefined,
    updateToken: visible,
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: epoch is a refresh trigger, not a value the effect reads.
  useEffect(() => {
    let active = true;
    setLoading(true);
    void api
      .countries(sourceId)
      .then((data) => {
        if (active) {
          setCountries(data);
          setError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) setError(errorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sourceId, epoch]);
  function open(code: string) {
    useUiStore.getState().setCountry(code);
    useUiStore.getState().setSearch('');
    navigate('/channels');
  }
  return (
    <section className="page catalogue-page">
      <header className="page-heading">
        <div>
          <h1>{t('nav.countries')}</h1>
          <p className="muted">{t('countries.hint')}</p>
        </div>
      </header>
      <label className="search-field country-search">
        <Icon name="search" size={18} />
        <span className="sr-only">{t('countries.search')}</span>
        <input
          id="page-focus-start"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('countries.searchPlaceholder')}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              focus.focusIndex(0);
            }
          }}
        />
      </label>
      {error && <ErrorNotice message={error} />}
      {loading && <Loading />}
      {!loading && !visible.length && (
        <Empty
          title={t(countries.length ? 'countries.noMatch' : 'countries.empty')}
          icon={countries.length ? 'search' : 'globe'}
        >
          <p>{t('countries.emptyHint')}</p>
          <Link className="button primary" to="/sources">
            {t('common.manageSources')}
          </Link>
        </Empty>
      )}
      <section
        ref={viewport}
        className="virtual-viewport"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must stay keyboard-focusable and is the focus fallback for virtualized cards.
        tabIndex={0}
        aria-label={t('nav.countries')}
        onKeyDown={(event) => {
          focus.onKeyDown(event);
          if (!event.defaultPrevented && readingKey(event) === 'ArrowLeft') {
            event.preventDefault();
            focusNavigation();
          }
          if (!event.defaultPrevented && event.key === 'ArrowUp') {
            event.preventDefault();
            focusPageStart();
          }
        }}
      >
        <div className="virtual-canvas" style={{ height: virtual.getTotalSize() }}>
          {virtual.getVirtualItems().map((row) => (
            <div
              key={row.key}
              className="channel-row country-row"
              style={
                {
                  transform: `translateY(${row.start}px)`,
                  height: row.size,
                  '--columns': columns,
                } as CSSProperties
              }
            >
              {Array.from({ length: columns }, (_, col) => row.index * columns + col).map(
                (index) => {
                  const country = visible[index];
                  return country ? (
                    <button
                      key={country.code}
                      type="button"
                      className="country-card"
                      {...focus.bind(index)}
                      onClick={() => open(country.code)}
                    >
                      <Flag code={country.code} />
                      <strong>{countryName(country.code)}</strong>
                      <span className="country-count">
                        {t('countries.count', { count: country.count })}
                      </span>
                    </button>
                  ) : null;
                },
              )}
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}
