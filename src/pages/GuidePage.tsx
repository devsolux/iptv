import { useVirtualizer } from '@tanstack/react-virtual';
import { type FocusEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ChannelArt } from '../components/ChannelArt';
import { Empty, ErrorNotice, Loading } from '../components/Feedback';
import { Filters, NoMatches, useFiltered } from '../components/Filters';
import { Icon } from '../components/Icon';
import { focusNavigation, focusPageStart } from '../components/Shell';
import { useCatalogue } from '../hooks/useCatalogue';
import { dpadScope, readingKey } from '../hooks/useDpadScope';
import { useFilters } from '../hooks/useFilters';
import { NARROW, useMediaQuery } from '../hooks/useMediaQuery';
import { useScrollbarSpace } from '../hooks/useScrollbarSpace';
import { api, BridgeError, errorMessage } from '../lib/bridge';
import type { Channel, Programme } from '../lib/contracts';
import { nearestAtTime, timelineSpans } from '../lib/focus';
import type { Text } from '../lib/i18n/catalog';
import { useI18n } from '../store/language';
import { useUiStore } from '../store/ui';

const SLOT = 1800;
const initialStart = () => Math.floor(Date.now() / 1000 / SLOT) * SLOT;
interface Selection {
  index: number;
  time: number;
  header: boolean;
}
export default function GuidePage() {
  const { t, number, date, dir } = useI18n();
  const clock = (value: number) => date(value, { hour: '2-digit', minute: '2-digit' });
  // Time runs in reading direction, like the columns of the page.
  const startEdge = dir === 'rtl' ? 'right' : 'left';
  // Half an hour needs enough width for a title: a phone shows a shorter part of the day.
  const slots = useMediaQuery(NARROW) ? 3 : 6;
  const length = slots * SLOT;
  const filters = useFilters();
  const catalogue = useCatalogue(filters);
  const viewport = useRef<HTMLElement>(null);
  useScrollbarSpace(viewport);
  const navigate = useNavigate();
  const [start, setStart] = useState(initialStart);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [error, setError] = useState<Text | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);
  const [selection, setSelection] = useState<Selection>({ index: 0, time: now, header: false });
  const selected = useRef(selection);
  selected.current = selection;
  const pending = useRef(false);
  /** The focused button, also after a refresh or another time window has replaced it. */
  const focused = useRef<HTMLButtonElement | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const virtual = useVirtualizer({
    count: catalogue.total,
    getScrollElement: () => viewport.current,
    estimateSize: () => 72,
    overscan: 2,
  });
  const rows = virtual.getVirtualItems();
  const first = rows[0]?.index ?? 0;
  const last = rows[rows.length - 1]?.index ?? 0;
  const visible = rows
    .map((row) => catalogue.pager.at(row.index))
    .filter((channel): channel is Channel => Boolean(channel))
    .slice(0, 40);
  const ids = visible.map((channel) => channel.id).join(',');
  useEffect(() => {
    if (catalogue.total) catalogue.pager.wantRange(first, last);
  }, [catalogue.pager, catalogue.total, first, last]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!ids || catalogue.revision === null) {
      setProgrammes([]);
      return;
    }
    let active = true;
    setGuideLoading(true);
    const query = {
      channelIds: ids.split(','),
      start,
      end: start + length,
      revision: catalogue.revision,
    };
    const timer = window.setTimeout(() => {
      void api
        .guide(query)
        .then((result) => {
          if (active) {
            setProgrammes(result.items);
            setError(null);
          }
        })
        .catch((error: unknown) => {
          if (!active) return;
          if (error instanceof BridgeError && error.code === 'STALE')
            useUiStore.getState().invalidate();
          else setError(errorMessage(error));
        })
        .finally(() => {
          if (active) setGuideLoading(false);
        });
    }, 80);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [ids, start, length, catalogue.revision]);
  const schedules = useMemo(() => {
    const grouped = new Map<string, Programme[]>();
    for (const programme of programmes) {
      const list = grouped.get(programme.channelId) ?? [];
      list.push(programme);
      grouped.set(programme.channelId, list);
    }
    return new Map(
      [...grouped].map(([id, items]) => [id, timelineSpans(items, start, start + length)]),
    );
  }, [programmes, start, length]);
  const requestFocus = (next: Selection) => {
    if (!catalogue.total) return;
    const clamped = { ...next, index: Math.min(catalogue.total - 1, Math.max(0, next.index)) };
    selected.current = clamped;
    pending.current = true;
    setSelection(clamped);
    catalogue.pager.wantRange(clamped.index, clamped.index + 4);
    virtual.scrollToIndex(clamped.index, { align: 'auto' });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: loaded pages and scrolled rows may mount the button to focus.
  useLayoutEffect(() => {
    if (focused.current && !focused.current.isConnected) {
      focused.current = null;
      if (document.activeElement === document.body)
        viewport.current?.focus({ preventScroll: true });
    }
    const held = !focused.current && document.activeElement === viewport.current;
    if (!(pending.current || held) || guideLoading) return;
    const channel = catalogue.pager.at(selection.index);
    if (!channel) return;
    const programme = nearestAtTime(
      schedules.get(channel.id)?.map((span) => span.item) ?? [],
      selection.time,
    );
    const suffix = selection.header ? 'header' : programme ? String(programme.start) : 'empty';
    const button = buttons.current.get(`${channel.id}:${suffix}`);
    if (button) {
      button.focus({ preventScroll: true });
      pending.current = false;
    }
  }, [selection, schedules, guideLoading, catalogue.pager, catalogue.pages, first, last]);
  const bind = (channel: Channel, index: number, suffix: string, time: number, header = false) => ({
    ref: (element: HTMLButtonElement | null) => {
      const key = `${channel.id}:${suffix}`;
      if (element) buttons.current.set(key, element);
      else buttons.current.delete(key);
    },
    onFocus: (event: FocusEvent<HTMLButtonElement>) => {
      focused.current = event.currentTarget;
      const value = { index, time: pending.current ? selected.current.time : time, header };
      selected.current = value;
      setSelection(value);
    },
  });
  function play(channel: Channel) {
    navigate(`/play/${channel.id}`, { state: { variants: channel.variants } });
  }
  function moveWindow(direction: number) {
    const next = start + direction * length;
    if (next < now - 86400 || next > now + 14 * 86400) return;
    setStart(next);
    setProgrammes([]);
    setGuideLoading(true); // Nothing to focus yet: the rows show a placeholder until then.
    requestFocus({
      ...selected.current,
      time: direction > 0 ? next : next + length - 1,
      header: false,
    });
  }
  const filtered = useFiltered();
  const none = catalogue.ready && !catalogue.total && !catalogue.error;
  const onAir = now >= start && now < start + length;
  const nowLine = { [startEdge]: `${((now - start) / length) * 100}%` };
  const activeChannel = catalogue.pager.at(selection.index);
  const activeProgramme = activeChannel
    ? nearestAtTime(schedules.get(activeChannel.id)?.map((span) => span.item) ?? [], selection.time)
    : undefined;
  return (
    <section className="page guide-page" data-cached-pages={catalogue.pages.size}>
      <header className="page-heading">
        <div>
          <h1>{t('nav.guide')}</h1>
          <p className="muted">
            {t('guide.timezone', {
              date: date(start, { weekday: 'long', day: 'numeric', month: 'long' }),
            })}
          </p>
        </div>
        <div
          className="heading-actions segments"
          id="page-actions"
          role="toolbar"
          aria-label={t('guide.window')}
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
            className="button secondary"
            title={t('guide.previous')}
            aria-label={t('guide.previous')}
            onClick={() => moveWindow(-1)}
          >
            <Icon name="back" size={18} />
          </button>
          <button
            type="button"
            data-focus
            className="button secondary"
            onClick={() => {
              const next = initialStart();
              setStart(next);
              requestFocus({ ...selection, time: now, header: false });
            }}
          >
            {t('guide.now')}
          </button>
          <button
            type="button"
            data-focus
            className="button secondary"
            title={t('guide.next')}
            aria-label={t('guide.next')}
            onClick={() => moveWindow(1)}
          >
            <Icon name="next" size={18} />
          </button>
        </div>
      </header>
      <Filters onEnterContent={() => requestFocus({ ...selection, index: 0, header: false })} />
      {error && <ErrorNotice message={error} />}
      {catalogue.error ? (
        <ErrorNotice
          message={errorMessage(catalogue.error)}
          onRetry={() => catalogue.pager.reset(filters)}
        />
      ) : null}
      {!catalogue.ready && <Loading label={t('guide.opening')} />}
      {none && filtered && <NoMatches />}
      {none && !filtered && (
        <Empty title={t('guide.empty')} icon="guide">
          <p>{t('guide.emptyHint')}</p>
        </Empty>
      )}
      <div className="guide-axis">
        <strong>{date(start, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>
        <div className="guide-times">
          {Array.from({ length: slots }, (_, index) => start + index * SLOT).map((time) => (
            <span key={time}>{clock(time)}</span>
          ))}
          {onAir && <i className="now-knob" style={nowLine} />}
        </div>
      </div>
      <section
        ref={viewport}
        className="virtual-viewport guide-viewport"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must stay keyboard-focusable and is the focus fallback for virtualized rows.
        tabIndex={0}
        aria-label={t('nav.guide')}
        onKeyDown={(event) => {
          const current = selected.current;
          const key = readingKey(event);
          if (key === 'ArrowUp') {
            event.preventDefault();
            if (!current.index) focusPageStart();
            else requestFocus({ ...current, index: current.index - 1 });
          } else if (key === 'ArrowDown') {
            event.preventDefault();
            requestFocus({ ...current, index: current.index + 1 });
          } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
            event.preventDefault();
            const forward = key === 'ArrowRight';
            if (current.header && !forward) {
              focusNavigation();
              return;
            }
            const channel = catalogue.pager.at(current.index);
            const list = channel ? (schedules.get(channel.id)?.map((span) => span.item) ?? []) : [];
            if (current.header) {
              requestFocus({ ...current, header: false, time: list[0]?.start ?? start });
              return;
            }
            const active = nearestAtTime(list, current.time);
            const index = active ? list.indexOf(active) : -1;
            const next = list[index + (forward ? 1 : -1)];
            if (next) requestFocus({ ...current, time: Math.max(start, next.start) + 1 });
            else if (forward) moveWindow(1);
            else requestFocus({ ...current, header: true });
          } else if (key === 'Enter' && event.target === event.currentTarget && activeChannel)
            play(activeChannel);
        }}
      >
        <div className="virtual-canvas" style={{ height: virtual.getTotalSize() }}>
          {rows.map((row) => {
            const channel = catalogue.pager.at(row.index);
            if (!channel)
              return (
                <div
                  key={row.key}
                  className="guide-row skeleton"
                  style={{ height: row.size, transform: `translateY(${row.start}px)` }}
                />
              );
            const spans = schedules.get(channel.id) ?? [];
            const chosen = nearestAtTime(
              spans.map((span) => span.item),
              selection.time,
            );
            return (
              <div
                className="guide-row"
                key={row.key}
                style={{ height: row.size, transform: `translateY(${row.start}px)` }}
              >
                <button
                  type="button"
                  className="guide-channel"
                  tabIndex={selection.index === row.index && selection.header ? 0 : -1}
                  {...bind(channel, row.index, 'header', selection.time, true)}
                  onClick={() => play(channel)}
                >
                  <ChannelArt name={channel.name} logoUrl={channel.logoUrl} compact />
                  <span className="guide-identity">
                    <strong dir="auto">{channel.name}</strong>
                    <span className="channel-number">
                      {number(row.index + 1, { minimumIntegerDigits: 3, useGrouping: false })}
                    </span>
                  </span>
                </button>
                <div className="programme-track">
                  {!spans.length && (
                    <button
                      type="button"
                      className="programme empty-programme"
                      tabIndex={selection.index === row.index && !selection.header ? 0 : -1}
                      {...bind(channel, row.index, 'empty', selection.time)}
                      onClick={() => play(channel)}
                    >
                      {t(guideLoading ? 'guide.loading' : 'guide.noData')}
                    </button>
                  )}
                  {spans.map(({ item, left, width }) => (
                    <button
                      key={`${item.start}:${item.end}:${item.title}`}
                      type="button"
                      className={`programme${item.start <= now && now < item.end ? ' is-on-air' : ''}`}
                      style={{ [startEdge]: `${left}%`, width: `${width}%` }}
                      tabIndex={
                        selection.index === row.index && !selection.header && chosen === item
                          ? 0
                          : -1
                      }
                      {...bind(
                        channel,
                        row.index,
                        String(item.start),
                        Math.max(start, item.start) + 1,
                      )}
                      onClick={() => play(channel)}
                      aria-label={t('guide.programme', {
                        title: item.title || t('guide.untitled'),
                        time: clock(item.start),
                        channel: channel.name,
                      })}
                    >
                      <strong dir="auto">{item.title || t('guide.untitled')}</strong>
                      <small className="programme-time">{clock(item.start)}</small>
                    </button>
                  ))}
                  {onAir && <div className="now-line" style={nowLine} aria-hidden="true" />}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <aside className="programme-detail" aria-live="polite">
        <strong dir="auto">
          {activeProgramme?.title || activeChannel?.name || t('guide.explore')}
        </strong>
        {activeProgramme && (
          <small>
            {t('guide.range', {
              start: clock(activeProgramme.start),
              end: clock(activeProgramme.end),
            })}
          </small>
        )}
        <p dir="auto">{activeProgramme?.description || t('guide.help')}</p>
      </aside>
    </section>
  );
}
