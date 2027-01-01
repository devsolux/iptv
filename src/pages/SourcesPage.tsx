import { type FormEvent, type SyntheticEvent, useEffect, useRef, useState } from 'react';
import { ErrorNotice } from '../components/Feedback';
import { Icon } from '../components/Icon';
import { IptvOrgFields } from '../components/IptvOrgFields';
import { Modal } from '../components/Modal';
import { focusNavigation, focusPageStart } from '../components/Shell';
import { dpadScope, leavesPage } from '../hooks/useDpadScope';
import { api, BridgeError, errorMessage, isPreview } from '../lib/bridge';
import type { IptvOrgCatalog, Job, Source, SourceInput } from '../lib/contracts';
import type { MessageKey, Text } from '../lib/i18n/catalog';
import { buildIptvOrgConfig, defaultIptvOrgValues, type IptvOrgFormValues } from '../lib/iptv-org';
import { useI18n } from '../store/language';
import { useUiStore } from '../store/ui';

// URLs may legitimately contain commas (query strings, tokens): split them on lines only.
const lines = (value: string, separator: RegExp = /\r?\n/) =>
  value
    .split(separator)
    .map((line) => line.trim())
    .filter(Boolean);
const PHASES: Readonly<Record<string, MessageKey>> = {
  waiting: 'phase.waiting',
  playlist: 'phase.playlist',
  metadata: 'phase.metadata',
  selection: 'phase.selection',
  epg: 'phase.epg',
  activating: 'phase.activating',
  ready: 'phase.ready',
};
type Field = HTMLInputElement | HTMLTextAreaElement;
function invalidField({ validity }: Field): MessageKey {
  if (validity.valueMissing) return 'validation.required';
  if (validity.typeMismatch) return 'validation.url';
  return validity.patternMismatch ? 'validation.country' : 'validation.hours';
}
export default function SourcesPage() {
  const { t, text, date } = useI18n();
  const [sources, setSources] = useState<Source[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [error, setError] = useState<Text | null>(null);
  const [pollError, setPollError] = useState<Text | null>(null);
  const [saving, setSaving] = useState(false);
  const [remove, setRemove] = useState<Source | null>(null);
  const [removeError, setRemoveError] = useState<Text | null>(null);
  const [refresh, setRefresh] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  /** The control with the focus, kept while the page itself takes it away. */
  const focused = useRef<HTMLElement | null>(null);
  const [kind, setKind] = useState<'m3u' | 'iptv-org'>('m3u');
  const [org, setOrg] = useState<IptvOrgFormValues>(defaultIptvOrgValues);
  const [catalog, setCatalog] = useState<IptvOrgCatalog | null>(null);
  const [catalogState, setCatalogState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  useEffect(() => {
    // Presentation lists for the pickers; codes can always be typed without them.
    if (kind !== 'iptv-org' || catalogState !== 'idle') return;
    setCatalogState('loading');
    void api
      .iptvOrgCatalog(null, null)
      .then((result) => {
        setCatalog(result);
        setCatalogState('ready');
      })
      .catch(() => setCatalogState('failed'));
  }, [kind, catalogState]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: refresh restarts polling immediately after an action.
  useEffect(() => {
    let active = true;
    let pending = false;
    async function load() {
      if (pending || document.visibilityState === 'hidden') return;
      pending = true;
      try {
        const [sources, jobs] = await Promise.all([api.sources(), api.jobs()]);
        if (active) {
          setSources(sources);
          setJobs(jobs);
          setPollError(null);
        }
      } catch (error) {
        if (active) setPollError(errorMessage(error));
      } finally {
        pending = false;
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 1500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [refresh]);
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || isPreview) return;
    const data = new FormData(event.currentTarget);
    let input: SourceInput;
    if (kind === 'iptv-org') {
      const built = buildIptvOrgConfig(org);
      if (!built.ok) {
        setError(built.error);
        return;
      }
      input = {
        name: String(data.get('name') ?? '').trim(),
        playlistUrl: built.playlistBase,
        epgUrls: lines(String(data.get('epg') ?? '')),
        cdnHosts: [],
        allowHttp: data.get('http') === 'on',
        allowLan: false,
        acceptInvalidCerts: data.get('tls') === 'on',
        countryCode: '',
        iptvOrg: built.config,
      };
    } else {
      // The own-playlist contract is unchanged; the iptv-org section is simply absent.
      input = {
        name: String(data.get('name') ?? '').trim(),
        playlistUrl: String(data.get('playlist') ?? '').trim(),
        epgUrls: lines(String(data.get('epg') ?? '')),
        cdnHosts: lines(String(data.get('cdn') ?? ''), /[\s,]+/).map((host) => host.toLowerCase()),
        allowHttp: data.get('http') === 'on',
        allowLan: data.get('lan') === 'on',
        acceptInvalidCerts: data.get('tls') === 'on',
        countryCode: String(data.get('country') ?? '')
          .trim()
          .toUpperCase(),
        iptvOrg: null,
      };
    }
    setSaving(true);
    setError(null);
    try {
      const id = await api.addSource(input);
      form.current?.reset(); // Do not leave provider credentials in form fields after saving.
      setOrg(defaultIptvOrgValues);
      try {
        await api.refreshSource(id);
      } catch (error) {
        if (!(error instanceof BridgeError && error.code === 'BUSY')) throw error;
      }
      setRefresh((n) => n + 1);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }
  async function run(source: Source) {
    setError(null);
    try {
      await api.refreshSource(source.id);
      setRefresh((n) => n + 1);
    } catch (error) {
      setError(errorMessage(error));
    }
  }
  async function cancel(job: Job) {
    try {
      await api.cancelJob(job.id);
      setRefresh((n) => n + 1);
    } catch (error) {
      setError(errorMessage(error));
    }
  }
  async function deleteSource() {
    if (!remove) return;
    setSaving(true);
    setRemoveError(null);
    try {
      await api.removeSource(remove.id);
      setRemove(null);
      const ui = useUiStore.getState();
      // A filter on another source still applies; its group list did not change.
      if (ui.sourceId === null || ui.sourceId === remove.id) ui.setSource(null);
      ui.invalidate();
      setRefresh((n) => n + 1);
    } catch (error) {
      setRemoveError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }
  // A source is removed together with its buttons, and saving disables the one that was pressed.
  useEffect(() => {
    const last = focused.current;
    if (!last || document.activeElement !== document.body) return;
    if (!last.isConnected) focusPageStart();
    else if (!last.matches(':disabled')) last.focus({ preventScroll: true });
  });
  // The WebView would explain a refused field in its own language.
  function explain(event: SyntheticEvent<HTMLFormElement>) {
    const field = event.target as Field;
    field.setCustomValidity('');
    field.setCustomValidity(t(invalidField(field)));
  }
  return (
    <section
      className="page sources-page scroll-page"
      aria-labelledby="sources-title"
      onFocus={(event) => {
        focused.current = event.target;
      }}
      onBlur={(event) => {
        // A click beside the controls gives the focus up on purpose.
        if (event.target.isConnected && !event.target.matches(':disabled')) focused.current = null;
      }}
      onKeyDown={(event) => {
        if (leavesPage(event)) {
          event.preventDefault();
          focusNavigation();
        } else dpadScope(event);
      }}
    >
      <header className="page-heading">
        <div>
          <h1 id="sources-title">{t('nav.sources')}</h1>
          <p className="muted">{t('sources.hint')}</p>
        </div>
      </header>
      {(error ?? pollError) && (
        <ErrorNotice
          message={(error ?? pollError) as Text}
          onRetry={() => {
            setError(null);
            setPollError(null);
            setRefresh((n) => n + 1);
          }}
        />
      )}
      <div className="sources-layout">
        <div className="source-list">
          {sources.length === 0 && (
            <div className="info-card">
              <h2>{t('sources.empty')}</h2>
              <p>{t('sources.emptyHint')}</p>
            </div>
          )}
          {sources.map((source) => {
            const job = jobs.find((job) => job.sourceId === source.id);
            const busy = job && (job.state === 'queued' || job.state === 'running');
            return (
              <article className="source-card" key={source.id}>
                <div className="source-card-heading">
                  <span className="source-symbol">
                    <Icon name="sources" size={24} />
                  </span>
                  <div>
                    <h2>
                      <bdi>{source.name}</bdi>
                    </h2>
                    <p>
                      <bdi>
                        {source.kind === 'iptv-org' ? 'iptv-org' : t('sources.kindPlaylist')}
                      </bdi>{' '}
                      · {t('countries.count', { count: source.channels })} ·{' '}
                      {t(source.hasEpg ? 'sources.withGuide' : 'sources.withoutGuide')}
                    </p>
                  </div>
                </div>
                <p className="source-updated">
                  {source.updatedAt
                    ? t('sources.updated', {
                        date: date(source.updatedAt, { dateStyle: 'medium', timeStyle: 'short' }),
                      })
                    : t('sources.neverUpdated')}
                </p>
                {busy && (
                  <div className="job-progress" role="status">
                    <progress aria-label={t('sources.importing')} />
                    <span>
                      {t('sources.progress', {
                        phase: t(PHASES[job.phase] ?? 'sources.importing'),
                        count: job.processed,
                      })}
                    </span>
                  </div>
                )}
                {job?.state === 'failed' && (
                  <p className="inline-error" role="alert">
                    {job.error && text({ native: job.error })} {t('sources.unchanged')}
                  </p>
                )}
                {job?.state === 'cancelled' && <p className="muted">{t('sources.cancelled')}</p>}
                <div className="source-actions">
                  {busy ? (
                    <button
                      type="button"
                      data-focus
                      className="button secondary"
                      onClick={() => void cancel(job)}
                    >
                      {t('sources.cancel')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-focus
                      className="button secondary"
                      disabled={isPreview}
                      onClick={() => void run(source)}
                    >
                      <Icon name="refresh" size={16} />
                      {t('sources.refresh')}
                    </button>
                  )}
                  <button
                    type="button"
                    data-focus
                    className="button destructive"
                    disabled={Boolean(busy) || isPreview}
                    onClick={() => {
                      setRemoveError(null);
                      setRemove(source);
                    }}
                  >
                    {t('sources.remove')}
                  </button>
                </div>
              </article>
            );
          })}
          <div className="source-notes">
            <h3>{t('sources.notesTitle')}</h3>
            <p>{t('sources.notesImports')}</p>
            <p>{t('sources.notesGuide')}</p>
            <p>{t('sources.notesOrg')}</p>
          </div>
        </div>
        <form
          ref={form}
          className="source-form panel"
          onSubmit={(event) => void add(event)}
          onInvalidCapture={explain}
          onInput={(event) => (event.target as Field).setCustomValidity?.('')}
          autoComplete="off"
        >
          <h2>{t('form.title')}</h2>
          <fieldset className="source-type" disabled={saving}>
            <legend className="sr-only">{t('form.type')}</legend>
            <label className={kind === 'm3u' ? 'is-selected' : undefined}>
              <input
                data-focus
                type="radio"
                name="kind"
                value="m3u"
                checked={kind === 'm3u'}
                onChange={() => setKind('m3u')}
              />
              <span>{t('form.typePlaylist')}</span>
            </label>
            <label className={kind === 'iptv-org' ? 'is-selected' : undefined}>
              <input
                data-focus
                type="radio"
                name="kind"
                value="iptv-org"
                checked={kind === 'iptv-org'}
                onChange={() => setKind('iptv-org')}
              />
              <span>{t('form.typeOrg')}</span>
            </label>
          </fieldset>
          <label>
            {t('form.name')}
            <input
              className="text-field"
              id="page-focus-start"
              data-focus
              name="name"
              required
              maxLength={128}
              placeholder={t(
                kind === 'iptv-org' ? 'form.namePlaceholderOrg' : 'form.namePlaceholder',
              )}
              disabled={saving || isPreview}
            />
          </label>
          {kind === 'm3u' ? (
            <label>
              {t('form.playlist')}
              <input
                className="text-field"
                dir="ltr"
                data-focus
                name="playlist"
                type="url"
                required
                maxLength={16384}
                placeholder="https://provider.example/playlist.m3u"
                autoCapitalize="none"
                spellCheck={false}
                disabled={saving || isPreview}
              />
            </label>
          ) : (
            <IptvOrgFields
              values={org}
              onChange={setOrg}
              disabled={saving || isPreview}
              catalog={catalog}
              catalogState={catalogState}
            />
          )}
          <label>
            {t('form.guides')} <span className="optional">{t('form.guidesHint')}</span>
            <textarea
              className="text-field"
              dir="ltr"
              data-focus
              name="epg"
              rows={3}
              maxLength={65536}
              placeholder="https://provider.example/guide.xml.gz"
              autoCapitalize="none"
              spellCheck={false}
              disabled={saving || isPreview}
            />
          </label>
          {kind === 'm3u' && (
            <>
              <label>
                {t('form.country')} <span className="optional">{t('form.countryHint')}</span>
                <input
                  className="text-field"
                  dir="ltr"
                  data-focus
                  name="country"
                  maxLength={2}
                  pattern="[A-Za-z]{2}"
                  placeholder="DE"
                  autoCapitalize="characters"
                  disabled={saving || isPreview}
                />
              </label>
              <label>
                {t('form.hosts')} <span className="optional">{t('form.hostsHint')}</span>
                <textarea
                  className="text-field"
                  dir="ltr"
                  data-focus
                  name="cdn"
                  rows={2}
                  maxLength={8192}
                  placeholder="cdn.provider.example"
                  autoCapitalize="none"
                  spellCheck={false}
                  disabled={saving || isPreview}
                />
              </label>
            </>
          )}
          <div className="toggle-group">
            <label className="checkbox-label" key={`http-${kind}`}>
              <input
                data-focus
                name="http"
                type="checkbox"
                defaultChecked={kind === 'iptv-org'}
                disabled={saving || isPreview}
              />
              <span>{t(kind === 'iptv-org' ? 'form.httpOrg' : 'form.http')}</span>
            </label>
            {kind === 'm3u' && (
              <label className="checkbox-label">
                <input data-focus name="lan" type="checkbox" disabled={saving || isPreview} />
                <span>{t('form.lan')}</span>
              </label>
            )}
            <label className="checkbox-label">
              <input data-focus name="tls" type="checkbox" disabled={saving || isPreview} />
              <span>{t('form.certificates')}</span>
            </label>
          </div>
          <p className="field-help">{t(kind === 'iptv-org' ? 'form.trustOrg' : 'form.trust')}</p>
          <button
            type="submit"
            data-focus
            className="button primary full-width"
            disabled={saving || isPreview}
          >
            {t(saving ? 'form.saving' : 'form.submit')}
          </button>
          <p className="field-help">{t('form.privacy')}</p>
        </form>
      </div>
      {remove && (
        <Modal
          title={t('sources.removeTitle', { name: remove.name })}
          onClose={() => setRemove(null)}
        >
          <p>{t('sources.removeMessage')}</p>
          {removeError && <ErrorNotice message={removeError} />}
          <div className="modal-actions">
            <button
              type="button"
              data-focus
              className="button secondary"
              disabled={saving}
              onClick={() => setRemove(null)}
            >
              {t('sources.keep')}
            </button>
            <button
              type="button"
              data-focus
              className="button danger"
              disabled={saving}
              onClick={() => void deleteSource()}
            >
              {t('sources.removeConfirm')}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
