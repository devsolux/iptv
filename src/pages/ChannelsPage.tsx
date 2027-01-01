import { useVirtualizer } from '@tanstack/react-virtual';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChannelArt } from '../components/ChannelArt';
import { Empty, ErrorNotice, Loading } from '../components/Feedback';
import { Filters, NoMatches, useFiltered } from '../components/Filters';
import { Flag } from '../components/Flag';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { focusNavigation, focusPageStart } from '../components/Shell';
import { useCatalogue } from '../hooks/useCatalogue';
import { useColumns } from '../hooks/useColumns';
import { useDpadFocus } from '../hooks/useDpadFocus';
import { dpadScope, readingKey } from '../hooks/useDpadScope';
import { useFilters } from '../hooks/useFilters';
import { useScrollbarSpace } from '../hooks/useScrollbarSpace';
import { api, errorMessage, isPreview } from '../lib/bridge';
import type { Channel } from '../lib/contracts';
import type { Text } from '../lib/i18n/catalog';
import { useI18n } from '../store/language';
import { useUiStore } from '../store/ui';

export default function ChannelsPage({ favoritesOnly = false }: { favoritesOnly?: boolean }) {
  const { t, number } = useI18n();
  const filters = useFilters(favoritesOnly);
  const scope = JSON.stringify({ view: 'channels', filters });
  const bookmark = useMemo(() => useUiStore.getState().focus[scope], [scope]);
  const catalogue = useCatalogue(filters, bookmark?.index ?? 0);
  const viewport = useRef<HTMLElement>(null);
  const columns = useColumns(viewport, 210, 150);
  useScrollbarSpace(viewport);
  const navigate = useNavigate();
  const [action, setAction] = useState<Channel | null>(null);
  const [actionError, setActionError] = useState<Text | null>(null);
  const [saving, setSaving] = useState(false);
  const pendingRestore = useRef<number | null>(null);
  const virtual = useVirtualizer({
    count: Math.ceil(catalogue.total / columns),
    getScrollElement: () => viewport.current,
    estimateSize: () => 204,
    overscan: 2,
  });
  const items = virtual.getVirtualItems();
  const first = items[0]?.index ?? 0;
  const last = items[items.length - 1]?.index ?? 0;
  const focus = useDpadFocus({
    container: viewport,
    count: catalogue.total,
    columns,
    initialIndex: bookmark?.index ?? 0,
    scrollTo: (index) => virtual.scrollToIndex(Math.floor(index / columns), { align: 'auto' }),
    request: (index) => catalogue.pager.wantRange(index, index + columns),
    onFocus: (index) => {
      const channel = catalogue.pager.at(index);
      if (channel) useUiStore.getState().rememberFocus(scope, { index, id: channel.id });
    },
    updateToken: catalogue.pages,
  });
  useEffect(() => {
    if (catalogue.total) catalogue.pager.wantRange(first * columns, (last + 1) * columns - 1);
  }, [catalogue.pager, catalogue.total, first, last, columns]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: scope is the trigger: another list starts at its first channel.
  useEffect(() => {
    // The bookmark is for coming back to the page, not for someone who is still choosing filters.
    if (!bookmark || document.activeElement?.closest('.filter-panel')) {
      focus.select(0);
      return;
    }
    let active = true;
    void api
      .locate({ ...filters, offset: 0, limit: 1, revision: null }, bookmark.id)
      .then((result) => {
        if (active) {
          const index = result.index ?? 0;
          pendingRestore.current = index;
          catalogue.pager.reset(filters, index);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [scope, bookmark, filters, catalogue.pager, focus.select]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each loaded page may make the restored index focusable.
  useEffect(() => {
    if (pendingRestore.current !== null && catalogue.ready && catalogue.total) {
      const index = pendingRestore.current;
      pendingRestore.current = null;
      focus.focusIndex(index);
    }
  }, [catalogue.ready, catalogue.total, catalogue.pages, focus.focusIndex]);
  const filtered = useFiltered();
  const none = catalogue.ready && !catalogue.total && !catalogue.error;
  const play = (channel: Channel) =>
    navigate(`/play/${channel.id}`, { state: { variants: channel.variants } });
  const openActions = (index = focus.selected) => {
    const channel = catalogue.pager.at(index);
    if (channel) {
      setActionError(null);
      setAction(channel);
    }
  };
  async function favorite() {
    if (!action) return;
    setSaving(true);
    setActionError(null);
    try {
      await api.favorite(action.id, !action.favorite);
      useUiStore.getState().invalidate();
      setAction(null);
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="catalogue-page page" data-cached-pages={catalogue.pages.size}>
      <header className="page-heading">
        <div>
          <h1>{t(favoritesOnly ? 'nav.favorites' : 'nav.channels')}</h1>
          <p className="muted">
            {catalogue.ready
              ? t('channels.count', { count: catalogue.total })
              : t('channels.waiting')}
          </p>
        </div>
        <div
          className="heading-actions"
          id="page-actions"
          role="toolbar"
          aria-label={t('common.pageActions')}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              focusPageStart();
            } else dpadScope(event);
          }}
        >
          <button
            type="button"
            data-focus
            className="icon-button"
            title={t('channels.reload')}
            aria-label={t('channels.reload')}
            onClick={() => useUiStore.getState().invalidate()}
          >
            <Icon name="refresh" size={20} />
          </button>
          <button
            type="button"
            data-focus
            className="button secondary channel-actions"
            onClick={() => openActions()}
            disabled={!catalogue.total}
          >
            <span>{t('channels.actions')}</span> <Icon name="more" size={18} />
          </button>
        </div>
      </header>
      <Filters onEnterContent={() => focus.focusIndex(focus.selected)} />
      {catalogue.error ? (
        <ErrorNotice
          message={errorMessage(catalogue.error)}
          onRetry={() => catalogue.pager.reset(filters)}
        />
      ) : null}
      {!catalogue.ready && <Loading />}
      {none && filtered && <NoMatches />}
      {none && !filtered && (
        <Empty
          title={t(favoritesOnly ? 'favorites.empty' : 'channels.empty')}
          icon={favoritesOnly ? 'star' : 'channels'}
        >
          <p>{t(favoritesOnly ? 'favorites.emptyHint' : 'channels.emptyHint')}</p>
          <Link className="button primary" to="/sources">
            {t('common.manageSources')}
          </Link>
        </Empty>
      )}
      <section
        ref={viewport}
        className="virtual-viewport channel-viewport"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must stay keyboard-focusable and is the focus fallback for virtualized cards.
        tabIndex={0}
        aria-label={t('channels.grid')}
        data-roving-container
        onKeyDown={(event) => {
          if (event.key === 'ContextMenu' || event.key.toLowerCase() === 'm') {
            event.preventDefault();
            openActions();
            return;
          }
          if (event.key === 'Enter' && event.target === event.currentTarget) {
            const channel = catalogue.pager.at(focus.selected);
            if (channel) play(channel);
            return;
          }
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
          {items.map((row) => (
            <div
              key={row.key}
              className="channel-row"
              style={
                {
                  transform: `translateY(${row.start}px)`,
                  height: row.size,
                  '--columns': columns,
                } as CSSProperties
              }
            >
              {Array.from({ length: columns }, (_, col) => row.index * columns + col)
                .filter((index) => index < catalogue.total)
                .map((index) => {
                  const channel = catalogue.pager.at(index);
                  if (!channel)
                    return (
                      <div
                        key={`loading-${index}`}
                        className="channel-card skeleton"
                        aria-hidden="true"
                      >
                        <span className="channel-tile" />
                      </div>
                    );
                  const country = channel.country.split(/[,;\s]/)[0];
                  return (
                    <button
                      key={channel.id}
                      type="button"
                      className="channel-card"
                      data-channel-index={index}
                      {...focus.bind(index)}
                      onClick={() => play(channel)}
                      onContextMenu={(event) => {
                        event.preventDefault();
                        focus.focusIndex(index);
                        openActions(index);
                      }}
                      aria-label={t('channels.play', { name: channel.name })}
                    >
                      <ChannelArt name={channel.name} logoUrl={channel.logoUrl} />
                      {channel.favorite && (
                        <span className="channel-favorite">
                          <Icon name="star" size={13} filled />
                        </span>
                      )}
                      <span className="channel-name" dir="auto">
                        {channel.name}
                      </span>
                      <span className="channel-meta">
                        {country && <Flag code={country} />}
                        <span className="channel-number">
                          {number(index + 1, { minimumIntegerDigits: 3, useGrouping: false })}
                        </span>
                        {channel.hasEpg && <Icon name="guide" size={14} />}
                      </span>
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
      </section>
      <footer className="remote-hint">
        {t('channels.hintExplore')} <span>·</span> {t('channels.hintWatch')} <span>·</span>{' '}
        {t('channels.hintActions')} <span>·</span> {t('channels.hintBack')}
      </footer>
      {action && (
        <Modal
          title={action.name}
          onClose={() => {
            setAction(null);
            focus.focusIndex(focus.selected);
          }}
        >
          <p className="muted">
            {t('channels.variants', { count: action.variants })} ·{' '}
            {t(action.hasEpg ? 'channels.guideMatched' : 'channels.guideMissing')}
          </p>
          {actionError && <ErrorNotice message={actionError} />}
          <div className="modal-actions">
            <button
              type="button"
              data-focus
              className="button primary"
              onClick={() => play(action)}
            >
              {t('channels.watch')}
            </button>
            <button
              type="button"
              data-focus
              className="button secondary"
              disabled={saving || isPreview}
              onClick={() => void favorite()}
            >
              {t(action.favorite ? 'favorites.remove' : 'favorites.add')}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
