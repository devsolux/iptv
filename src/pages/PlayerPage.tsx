import { IonPage } from '@ionic/react';
import {
  type CSSProperties,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Loading } from '../components/Feedback';
import { Icon } from '../components/Icon';
import { dpadScope } from '../hooks/useDpadScope';
import { usePlayer } from '../hooks/usePlayer';
import type { Text } from '../lib/i18n/catalog';
import { useI18n } from '../store/language';

const IDLE_MS = 3200;
const NOTICE_MS = 5000;
const RETURN_TARGETS = ['/channels', '/guide', '/favorites', '/countries'];

export default function PlayerPage() {
  const { t, text, number, dir } = useI18n();
  function clock(seconds: number): string {
    const pad = (value: number) => number(value, { minimumIntegerDigits: 2 });
    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const rest = total % 60;
    return hours
      ? `${number(hours)}:${pad(minutes)}:${pad(rest)}`
      : `${number(minutes)}:${pad(rest)}`;
  }
  const { channelId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const video = useRef<HTMLVideoElement>(null);
  const surface = useRef<HTMLElement>(null);
  const [variant, setVariant] = useState(0);
  const tried = useRef(new Set<number>([0]));
  const [notice, setNotice] = useState<Text | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [idle, setIdle] = useState(false);
  const idleTimer = useRef<number | null>(null);
  const routeState = location.state as { returnTo?: unknown; variants?: unknown } | null;
  const returnTo =
    typeof routeState?.returnTo === 'string' && RETURN_TARGETS.includes(routeState.returnTo)
      ? routeState.returnTo
      : '/channels';
  const knownVariants = typeof routeState?.variants === 'number' ? routeState.variants : 0;
  const back = useCallback(() => {
    navigate(returnTo, { replace: true });
  }, [navigate, returnTo]);
  const player = usePlayer(video, channelId, variant, back);
  const variants = player.session?.variants ?? knownVariants;

  // A stream that never started is retried on the next untried variant before giving up.
  useEffect(() => {
    // Right after a change the state still describes the variant before it.
    if (player.variant !== variant || player.phase !== 'error' || !player.startFailed) return;
    const next = Array.from({ length: variants }, (_, index) => index).find(
      (index) => !tried.current.has(index),
    );
    if (next === undefined) return;
    tried.current.add(next);
    setNotice({
      key: 'player.nextVariant',
      params: { from: variant + 1, to: next + 1, total: variants },
    });
    setVariant(next);
  }, [player.variant, player.phase, player.startFailed, variants, variant]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: channelId is the reset trigger for the fallback state.
  useEffect(() => {
    tried.current = new Set([0]);
    setVariant(0);
    setNotice(null);
  }, [channelId]);
  useEffect(() => {
    if (player.phase === 'playing') setNotice(null);
  }, [player.phase]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const wake = useCallback(() => {
    setIdle(false);
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), IDLE_MS);
  }, []);
  useEffect(() => {
    wake();
    return () => {
      if (idleTimer.current) window.clearTimeout(idleTimer.current);
    };
  }, [wake]);
  useEffect(() => {
    const sync = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  // Keys only reach the player while something in it has the focus. The play button cannot take
  // it before a stream is open or after it failed; then the message offers what to do.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new phase or session enables, disables or removes the buttons.
  useEffect(() => {
    const prompt = surface.current?.querySelector<HTMLElement>('.player-message button');
    if (prompt) prompt.focus();
    else focusControls();
  }, [player.phase, player.session]);

  const hideable = player.phase === 'playing' || player.phase === 'buffering';
  const chromeHidden = idle && hideable;
  const paused = player.phase !== 'playing' && player.phase !== 'buffering';
  const { position } = player;
  const dvrWindow = position.seekableEnd - position.seekableStart;
  const dvr = player.live && dvrWindow > 60;
  const vod = !player.live && position.duration > 0;
  const behind = player.live && position.liveEdge - position.current > position.liveSlack;
  const played = vod ? position.current : Math.max(0, position.current - position.seekableStart);
  const title = player.session?.title ?? t('player.openingChannel');

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await surface.current?.requestFullscreen();
    } catch {
      setNotice({ key: 'player.noFullscreen' });
    }
  }
  function focusControls() {
    const active = document.activeElement;
    if (!surface.current?.contains(active) || active?.matches('section, :disabled'))
      surface.current?.querySelector<HTMLElement>('#player-focus')?.focus();
  }
  function keyDown(event: KeyboardEvent<HTMLElement>) {
    const target = event.target;
    const inField = target instanceof HTMLInputElement || target instanceof HTMLSelectElement;
    if (chromeHidden) {
      // The first key only reveals the controls; Back still flows to the navigation layer.
      wake();
      focusControls();
      if (event.key !== 'Escape') {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    wake();
    // Space belongs to the button that has the focus; the play button is one of them.
    const press = event.key === ' ' && !inField && !(target instanceof HTMLButtonElement);
    if (press || (event.key === 'MediaPlayPause' && !inField)) {
      event.preventDefault();
      player.toggle();
    } else if (event.key === 'MediaPlay') {
      event.preventDefault();
      if (video.current?.paused) player.toggle();
    } else if (event.key === 'MediaPause') {
      event.preventDefault();
      if (!video.current?.paused) player.toggle();
    } else if (event.key === 'MediaRewind' || event.key === 'MediaTrackPrevious') {
      event.preventDefault();
      player.seek(-10);
    } else if (event.key === 'MediaFastForward' || event.key === 'MediaTrackNext') {
      event.preventDefault();
      player.seek(10);
    } else if (event.key === 'MediaStop') {
      event.preventDefault();
      back();
    } else if ((event.key === 'f' || event.key === 'F') && !inField) {
      event.preventDefault();
      void toggleFullscreen();
    } else if ((event.key === 'm' || event.key === 'M') && !inField) {
      event.preventDefault();
      player.mute();
    } else if (
      target instanceof HTMLInputElement &&
      target.type === 'range' &&
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    ) {
      /* Sliders adjust natively with left and right. */
    } else if (
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
      target === event.currentTarget
    ) {
      event.preventDefault();
      player.seek(event.key === 'ArrowLeft' ? -10 : 10);
    } else dpadScope(event);
  }
  return (
    <IonPage>
      <section
        ref={surface}
        className={`player-page${fullscreen ? ' is-fullscreen' : ''}${chromeHidden ? ' is-idle' : ''}`}
        aria-label={t('player.label')}
        onKeyDown={keyDown}
        onMouseMove={wake}
        onPointerDown={wake}
      >
        <div className="video-stage">
          {/* biome-ignore lint/a11y/useMediaCaption: live captions arrive as stream text tracks exposed by the player. */}
          <video
            ref={video}
            playsInline
            preload="metadata"
            aria-label={player.session?.title ?? t('player.video')}
            onClick={player.toggle}
            onDoubleClick={() => void toggleFullscreen()}
          />
          {(player.phase === 'opening' || player.phase === 'buffering') && (
            <div className={`player-overlay${player.phase === 'buffering' ? ' soft' : ''}`}>
              <Loading
                label={
                  player.session?.native
                    ? t('player.native')
                    : player.message
                      ? text(player.message)
                      : t(player.phase === 'opening' ? 'player.preparing' : 'player.buffering')
                }
              />
            </div>
          )}
          {(player.phase === 'error' || player.phase === 'gesture') && (
            <div className="player-overlay">
              <div className="player-message" role="alert">
                {player.message && <p>{text(player.message)}</p>}
                <div className="player-message-actions">
                  <button
                    type="button"
                    data-focus
                    className="button primary"
                    onClick={player.phase === 'gesture' ? player.toggle : player.retry}
                  >
                    {t(player.phase === 'gesture' ? 'player.start' : 'player.retry')}
                  </button>
                  {player.phase === 'error' && variants > 1 && (
                    <button
                      type="button"
                      data-focus
                      className="button secondary"
                      onClick={() => {
                        const next = (variant + 1) % variants;
                        tried.current.add(next);
                        setVariant(next);
                      }}
                    >
                      {t('player.tryVariant', { number: ((variant + 1) % variants) + 1 })}
                    </button>
                  )}
                  <button type="button" data-focus className="button secondary" onClick={back}>
                    {t('player.backToChannels')}
                  </button>
                </div>
              </div>
            </div>
          )}
          {notice && (
            <div className="player-notice" role="status">
              {text(notice)}
            </div>
          )}
          <header className="player-chrome player-top">
            <button
              type="button"
              data-focus
              className="control-button"
              aria-label={t('player.back')}
              title={t('player.back')}
              onClick={back}
            >
              <Icon name="back" size={22} />
            </button>
            <div className="player-title">
              <h1 dir="auto">{title}</h1>
            </div>
            {player.live && (
              <span className="live-badge">
                <span />
                {t('player.live')}
              </span>
            )}
          </header>
          {!player.session?.native && (
            <footer
              className="player-chrome player-bottom"
              role="toolbar"
              aria-label={t('player.controls')}
              // Time and transport controls run from left to right in every language.
              dir="ltr"
            >
              {(dvr || vod) && (
                <input
                  data-focus
                  className="timeline"
                  type="range"
                  aria-label={t('player.position')}
                  min={0}
                  max={Math.max(1, vod ? position.duration : dvrWindow)}
                  step={1}
                  value={played}
                  style={
                    {
                      '--filled': played / Math.max(1, vod ? position.duration : dvrWindow),
                    } as CSSProperties
                  }
                  onChange={(event) =>
                    player.seekTo(
                      vod
                        ? Number(event.target.value)
                        : position.seekableStart + Number(event.target.value),
                    )
                  }
                />
              )}
              <div className="control-row">
                <div className="control-group">
                  <button
                    type="button"
                    id="player-focus"
                    data-focus
                    className="control-button primary"
                    aria-label={t(paused ? 'player.play' : 'player.pause')}
                    title={t(paused ? 'player.play' : 'player.pause')}
                    onClick={player.toggle}
                    disabled={!player.session || player.phase === 'error'}
                  >
                    <Icon name={paused ? 'play' : 'pause'} size={30} />
                  </button>
                  <button
                    type="button"
                    data-focus
                    className="control-button"
                    aria-label={t('player.rewind')}
                    title={t('player.rewind')}
                    onClick={() => player.seek(-10)}
                    disabled={!player.session}
                  >
                    <Icon name="rewind" size={24} />
                  </button>
                  <button
                    type="button"
                    data-focus
                    className="control-button"
                    aria-label={t('player.forward')}
                    title={t('player.forward')}
                    onClick={() => player.seek(10)}
                    disabled={!player.session}
                  >
                    <Icon name="forward" size={24} />
                  </button>
                  {behind && (
                    <button
                      type="button"
                      data-focus
                      className="control-button accent"
                      onClick={player.liveEdge}
                    >
                      <Icon name="live" size={18} />
                      {t('player.goLive')}
                    </button>
                  )}
                  <button
                    type="button"
                    data-focus
                    className="control-button"
                    aria-label={t(player.muted ? 'player.unmute' : 'player.mute')}
                    title={t(player.muted ? 'player.unmute' : 'player.mute')}
                    onClick={player.mute}
                  >
                    <Icon name={player.muted ? 'volumeOff' : 'volume'} size={20} />
                  </button>
                  <input
                    data-focus
                    className="volume"
                    type="range"
                    aria-label={t('player.volume')}
                    min={0}
                    max={1}
                    step={0.05}
                    value={player.muted ? 0 : player.volume}
                    style={{ '--filled': player.muted ? 0 : player.volume } as CSSProperties}
                    onChange={(event) => player.setVolume(Number(event.target.value))}
                  />
                </div>
                <div className="control-time" aria-live="off" dir={vod ? undefined : dir}>
                  {vod
                    ? t('player.time', {
                        current: clock(position.current),
                        total: clock(position.duration),
                      })
                    : player.live
                      ? behind
                        ? t('player.behind', {
                            time: clock(position.liveEdge - position.current),
                          })
                        : t('player.atLive')
                      : ''}
                </div>
                <div className="control-group">
                  {variants > 1 && (
                    <label className="control-select">
                      {t('player.stream')}
                      <select
                        data-focus
                        dir={dir}
                        aria-label={t('player.variant')}
                        value={variant}
                        onChange={(event) => {
                          const next = Number(event.target.value);
                          tried.current.add(next);
                          setVariant(next);
                        }}
                      >
                        {Array.from({ length: variants }, (_, index) => index).map((option) => (
                          <option key={option} value={option}>
                            {t('player.variantOption', { number: option + 1, total: variants })}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {player.audio.length > 1 && (
                    <label className="control-select">
                      {t('player.audio')}
                      <select
                        data-focus
                        dir={dir}
                        aria-label={t('player.audioTrack')}
                        value={player.selectedAudio}
                        onChange={(event) => player.chooseAudio(Number(event.target.value))}
                      >
                        {player.audio.map((track) => (
                          <option key={track.index} value={track.index}>
                            {track.label ?? t('player.audioNumber', { number: track.index + 1 })}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {player.subtitles.length > 0 && (
                    <label className="control-select">
                      {t('player.subtitles')}
                      <select
                        data-focus
                        dir={dir}
                        aria-label={t('player.subtitles')}
                        value={player.selectedSubtitle}
                        onChange={(event) => player.chooseSubtitle(Number(event.target.value))}
                      >
                        <option value={-1}>{t('player.subtitlesOff')}</option>
                        {player.subtitles.map((track) => (
                          <option key={track.index} value={track.index}>
                            {track.label ??
                              t('player.subtitlesNumber', { number: track.index + 1 })}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <button
                    type="button"
                    data-focus
                    className="control-button"
                    aria-label={t(fullscreen ? 'player.exitFullscreen' : 'player.fullscreen')}
                    title={t(fullscreen ? 'player.exitFullscreen' : 'player.fullscreen')}
                    onClick={() => void toggleFullscreen()}
                  >
                    <Icon name={fullscreen ? 'fullscreenExit' : 'fullscreen'} size={20} />
                  </button>
                </div>
              </div>
            </footer>
          )}
        </div>
      </section>
    </IonPage>
  );
}
