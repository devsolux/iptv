import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { api, BridgeError, errorMessage } from '../lib/bridge';
import type { Playback } from '../lib/contracts';
import type { Text } from '../lib/i18n/catalog';
import {
  CODEC,
  dashErrorCode,
  dashFailure,
  FORMAT,
  LOST,
  mediaFailure,
  permanentRelayFailure,
  ReconnectBudget,
  relayFailure,
  seekableWindow,
} from '../lib/playback';
import { languageStore } from '../store/language';

export interface Track {
  index: number;
  /** The stream's own name; `null` when it has none. */
  label: string | null;
}
export type Phase = 'opening' | 'buffering' | 'playing' | 'paused' | 'gesture' | 'error';
export interface Position {
  current: number;
  duration: number;
  seekableStart: number;
  seekableEnd: number;
  /** Where a live stream is normally watched: some segments before the last one it offers. */
  liveEdge: number;
  /** Distance to `liveEdge` in seconds that still counts as live. */
  liveSlack: number;
}
interface PlayerState {
  /** The variant this state belongs to; a new one is rendered once before its state is reset. */
  variant: number;
  phase: Phase;
  message: Text | null;
  /** The failure happened before any frame played, so another stream variant may help. */
  startFailed: boolean;
  session: Playback | null;
  live: boolean;
  muted: boolean;
  volume: number;
  position: Position;
  audio: Track[];
  subtitles: Track[];
  selectedAudio: number;
  selectedSubtitle: number;
}
interface TrackControls {
  audio: (index: number) => void;
  subtitle: (index: number) => void;
}
const initial: PlayerState = {
  variant: 0,
  phase: 'opening',
  message: null,
  startFailed: false,
  session: null,
  live: false,
  muted: false,
  volume: 1,
  position: {
    current: 0,
    duration: 0,
    seekableStart: 0,
    seekableEnd: 0,
    liveEdge: 0,
    liveSlack: 0,
  },
  audio: [],
  subtitles: [],
  selectedAudio: 0,
  selectedSubtitle: -1,
};
const RECONNECTING: Text = { key: 'player.reconnecting' };
/** Codes of a host or connection that may be back in a moment. */
const TEMPORARY = ['STREAM', 'NETWORK'];
function positionOf(element: HTMLVideoElement, liveEdge: number | null): Position {
  const seekable = seekableWindow(element.seekable);
  return {
    current: element.currentTime,
    duration: Number.isFinite(element.duration) ? element.duration : 0,
    seekableStart: seekable?.start ?? 0,
    seekableEnd: seekable?.end ?? 0,
    liveEdge: liveEdge ?? seekable?.end ?? 0,
    // An engine names the position it aims for, so one step of ten seconds back shows. Otherwise
    // only the newest moment is known, and playback always stays some seconds behind it.
    liveSlack: liveEdge === null ? 12 : 5,
  };
}

export function usePlayer(
  video: RefObject<HTMLVideoElement | null>,
  channelId: string,
  variant: number,
  onNativeEnd: () => void,
) {
  const [state, setState] = useState<PlayerState>(initial);
  const [attempt, setAttempt] = useState(0);
  const trackControls = useRef<TrackControls | null>(null);
  const onEnd = useRef(onNativeEnd);
  onEnd.current = onNativeEnd;
  const reconnects = useRef(new ReconnectBudget());
  /** Set while a dropped stream is reopened, so the new attempt says why it is loading. */
  const reconnecting = useRef(false);
  /** Survives a reconnection: a stream that played is not one that cannot be played. */
  const everPlayed = useRef(false);
  /** The running engine's live position in media time, if it knows one. */
  const engineEdge = useRef<(() => number | null) | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new channel or variant starts a fresh reconnection budget.
  useEffect(() => {
    reconnects.current.reset();
    reconnecting.current = false;
    everPlayed.current = false;
  }, [channelId, variant]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt is the retry trigger that reopens the session.
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let disposed = false;
    let session: Playback | null = null;
    let releaseEngine: () => void = () => undefined;
    let failed = false;
    let reopening: number | undefined;
    let mediaRecoveries = 0;
    let triedMpegts = false;
    let lastTick = 0;
    let live = false;
    /** Message to prefer when the native fallback fails after an engine already diagnosed it. */
    let pendingMessage: Text | null = null;
    setState({
      ...initial,
      variant,
      muted: element.muted,
      volume: element.volume,
      message: reconnecting.current ? RECONNECTING : null,
    });
    reconnecting.current = false;
    const patch = (change: Partial<PlayerState>) => {
      if (!disposed) setState((current) => ({ ...current, ...change }));
    };
    const position = () => positionOf(element, engineEdge.current?.() ?? null);
    /** Engines still report while they are released; that no longer describes the stream. */
    const over = () => disposed || failed;
    const markLive = (value: boolean) => {
      live = value;
      patch({ live: value });
    };
    const fail = (message: Text) => {
      if (disposed || failed) return;
      failed = true;
      const release = releaseEngine;
      releaseEngine = () => undefined;
      release();
      element.pause();
      patch({ phase: 'error', message, startFailed: !everPlayed.current });
      if (session) void api.closePlayback(session.sessionId).catch(() => undefined);
    };
    /**
     * A stream that already played and then dropped is reopened through a fresh relay session
     * (new probe, new engine) within a bounded budget; anything else fails with `message`.
     */
    const reconnect = (message: Text) => {
      if (disposed || failed) return;
      const delay = everPlayed.current ? reconnects.current.take(Date.now()) : null;
      if (delay === null) {
        fail(message);
        return;
      }
      failed = true;
      const release = releaseEngine;
      releaseEngine = () => undefined;
      release();
      reconnecting.current = true;
      patch({ phase: 'buffering', message: RECONNECTING });
      if (session) void api.closePlayback(session.sessionId).catch(() => undefined);
      reopening = window.setTimeout(() => setAttempt((value) => value + 1), delay);
    };
    const autoplay = () => {
      void element.play().catch((error: unknown) => {
        if (disposed || !(error instanceof DOMException)) return;
        if (error.name === 'NotAllowedError')
          patch({ phase: 'gesture', message: { key: 'playback.gesture' } });
        // AbortError: a newer load interrupted this play request; the next load reports itself.
        else if (error.name === 'NotSupportedError') fail(FORMAT);
        else if (error.name !== 'AbortError') fail({ key: 'playback.notStarted' });
      });
    };
    const startMpegts = async (type: 'mpegts' | 'flv', url: string) => {
      const { default: mpegts } = await import('mpegts.js');
      if (disposed || failed) return;
      if (!mpegts.isSupported()) {
        fail({ key: 'playback.noMpegts' });
        return;
      }
      releaseEngine();
      const player = mpegts.createPlayer(
        { type, isLive: true, url, cors: true, withCredentials: false },
        {
          enableWorker: false,
          enableStashBuffer: true,
          stashInitialSize: 384 * 1024,
          autoCleanupSourceBuffer: true,
          autoCleanupMaxBackwardDuration: 20,
          autoCleanupMinBackwardDuration: 10,
          liveBufferLatencyChasing: true,
          liveBufferLatencyMaxLatency: 8,
          liveBufferLatencyMinRemain: 2,
          lazyLoad: false,
        },
      );
      releaseEngine = () => {
        try {
          player.pause();
          player.unload();
          player.detachMediaElement();
          player.destroy();
        } catch {
          /* The engine is already gone. */
        }
        trackControls.current = null;
      };
      player.on(mpegts.Events.ERROR, (kind: string, _detail: string, info?: { code?: number }) => {
        if (kind !== mpegts.ErrorTypes.NETWORK_ERROR) {
          fail(CODEC);
          return;
        }
        const code = info?.code ?? 0;
        if (permanentRelayFailure(code)) fail(relayFailure(code));
        else reconnect(LOST);
      });
      markLive(true);
      player.attachMediaElement(element);
      player.load();
      autoplay();
    };
    const played = () =>
      setState((current) =>
        over() || current.phase === 'playing'
          ? current
          : {
              ...current,
              phase: 'buffering',
              // The play prompt is answered; the loading overlay must not keep showing it.
              message: current.phase === 'gesture' ? null : current.message,
            },
      );
    const playing = () => {
      if (over()) return;
      everPlayed.current = true;
      // The fallback works, so a later failure has its own cause.
      pendingMessage = null;
      patch({ phase: 'playing', message: null, position: position() });
    };
    /** A live stream only ends when its connection does; reopen it. */
    const ended = () => {
      if (live) reconnect(LOST);
      else setState((current) => (over() ? current : { ...current, phase: 'paused' }));
    };
    const paused = () => {
      if (!element.ended)
        setState((current) => (over() ? current : { ...current, phase: 'paused' }));
    };
    const waiting = () =>
      setState((current) => (over() ? current : { ...current, phase: 'buffering' }));
    const volume = () => patch({ muted: element.muted, volume: element.volume });
    const tick = () => {
      const now = Date.now();
      if (over() || now - lastTick < 500) return;
      lastTick = now;
      patch({ position: position() });
    };
    const nativeError = () => {
      const error = element.error;
      if (error?.code === 1) return; // Aborted by our own load() while switching.
      if (pendingMessage) {
        fail(pendingMessage);
        return;
      }
      if (error?.code === 4 && session?.kind === 'progressive' && !triedMpegts && session) {
        // WebKit cannot play raw MPEG-TS in a <video>; remux it through MSE instead.
        triedMpegts = true;
        void startMpegts('mpegts', session.url);
        return;
      }
      // One damaged segment must not end the evening; a stream that never played fails here too.
      if (error?.code === 2 || error?.code === 3) reconnect(mediaFailure(error.code));
      else fail(mediaFailure(error?.code));
    };
    const duration = () => {
      if (element.duration === Infinity || session?.kind === 'progressive')
        markLive(element.duration === Infinity);
      patch({ position: position() });
    };
    element.addEventListener('play', played);
    element.addEventListener('playing', playing);
    element.addEventListener('ended', ended);
    element.addEventListener('pause', paused);
    element.addEventListener('waiting', waiting);
    element.addEventListener('volumechange', volume);
    element.addEventListener('error', nativeError);
    element.addEventListener('durationchange', duration);
    element.addEventListener('timeupdate', tick);
    element.addEventListener('progress', tick);
    const open = async () => {
      try {
        const prepared = await api.openPlayback(channelId, variant);
        if (disposed) {
          await api.closePlayback(prepared.sessionId);
          return;
        }
        session = prepared;
        patch({ session, phase: 'buffering' });
        if (prepared.native) {
          const { t, language } = languageStore.getState().i18n;
          await api.playNative(prepared.sessionId, language, {
            retry: t('native.retry'),
            close: t('native.close'),
            ended: t('native.ended'),
            lost: t('native.lost'),
            format: t('native.format'),
            codec: t('native.codec'),
            audio: t('native.audio'),
            drm: t('native.drm'),
            stopped: t('native.stopped'),
          });
          if (!disposed) onEnd.current();
          return;
        }
        if (prepared.kind === 'hls') {
          // hls.js first: it tolerates sloppy playlists, reports why a stream fails and plays
          // HEVC in MPEG-TS; the WebView's native HLS player is the fallback for codecs its
          // media source cannot take.
          const nativeHls = element.canPlayType('application/vnd.apple.mpegurl') !== '';
          let nativeTried = !nativeHls;
          const startNative = () => {
            nativeTried = true;
            releaseEngine();
            element.src = prepared.url;
            releaseEngine = () => {
              element.removeAttribute('src');
              element.load();
            };
            autoplay();
          };
          const { default: Hls } = await import('hls.js');
          if (disposed) return;
          if (!Hls.isSupported()) {
            if (nativeHls) startNative();
            else fail({ key: 'playback.noHls' });
          } else {
            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: false,
              // TV screens gain nothing from variants above their size and Lite-class
              // devices cannot decode them smoothly.
              capLevelToPlayerSize: true,
              maxBufferLength: 12,
              maxMaxBufferLength: 20,
              maxBufferSize: 16 * 1024 * 1024,
              backBufferLength: 5,
              manifestLoadingMaxRetry: 2,
              levelLoadingMaxRetry: 3,
              fragLoadingMaxRetry: 4,
              // Otherwise the timeline of a live stream starts at zero and offers what its host
              // dropped long ago.
              liveDurationInfinity: true,
              debug: false,
            });
            releaseEngine = () => {
              engineEdge.current = null;
              hls.destroy();
              trackControls.current = null;
            };
            engineEdge.current = () => (live ? hls.liveSyncPosition : null);
            hls.on(Hls.Events.MANIFEST_PARSED, autoplay);
            hls.on(Hls.Events.LEVEL_LOADED, (_event, data) => markLive(data.details.live));
            hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () =>
              patch({
                audio: hls.audioTracks.map((track, index) => ({
                  index,
                  label: track.name || track.lang || null,
                })),
                selectedAudio: Math.max(0, hls.audioTrack),
              }),
            );
            // The engine starts with the tracks the stream marks as its defaults.
            hls.on(Hls.Events.AUDIO_TRACK_SWITCHING, () =>
              patch({ selectedAudio: Math.max(0, hls.audioTrack) }),
            );
            hls.on(Hls.Events.SUBTITLE_TRACK_SWITCH, () =>
              patch({ selectedSubtitle: hls.subtitleTrack }),
            );
            hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, () =>
              patch({
                subtitles: hls.subtitleTracks.map((track, index) => ({
                  index,
                  label: track.name || track.lang || null,
                })),
                selectedSubtitle: hls.subtitleTrack,
              }),
            );
            hls.on(Hls.Events.ERROR, (_event, data) => {
              if (!data.fatal || disposed) return;
              const detail = String(data.details);
              if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                const code = data.response?.code ?? 0;
                if (permanentRelayFailure(code)) fail(relayFailure(code));
                else reconnect(LOST);
                return;
              }
              const codecProblem = /codec|parsing/i.test(detail);
              if (
                data.type === Hls.ErrorTypes.MEDIA_ERROR &&
                !codecProblem &&
                mediaRecoveries++ < 2
              ) {
                hls.recoverMediaError();
                return;
              }
              if (!nativeTried) {
                pendingMessage = codecProblem ? CODEC : FORMAT;
                startNative();
              } else fail(codecProblem ? CODEC : FORMAT);
            });
            trackControls.current = {
              audio: (index) => {
                hls.audioTrack = index;
              },
              subtitle: (index) => {
                hls.subtitleTrack = index;
                hls.subtitleDisplay = index >= 0;
              },
            };
            hls.attachMedia(element);
            hls.loadSource(prepared.url);
          }
        } else if (prepared.kind === 'dash') {
          const dash = await import('dashjs');
          if (disposed) return;
          const player = dash.MediaPlayer().create();
          releaseEngine = () => {
            engineEdge.current = null;
            player.reset();
            trackControls.current = null;
          };
          player.updateSettings({
            debug: { logLevel: 0 },
            streaming: {
              buffer: {
                bufferTimeDefault: 12,
                bufferTimeAtTopQuality: 16,
                bufferTimeAtTopQualityLongForm: 16,
                bufferToKeep: 5,
              },
              retryAttempts: { MPD: 2, MediaSegment: 2, InitializationSegment: 2 },
            },
          });
          engineEdge.current = () => {
            const latency = live ? player.getCurrentLiveLatency() : Number.NaN;
            if (Number.isNaN(latency)) return null;
            return element.currentTime + latency - player.getTargetLiveDelay();
          };
          // The engine starts with the tracks the stream marks as its defaults.
          const selectedTracks = () => {
            const audio = player.getCurrentTrackFor('audio');
            patch({
              selectedAudio: audio ? Math.max(0, player.getTracksFor('audio').indexOf(audio)) : 0,
              selectedSubtitle: player.isTextEnabled() ? player.getCurrentTextTrackIndex() : -1,
            });
          };
          player.on(dash.MediaPlayer.events.TEXT_TRACKS_ADDED, selectedTracks);
          player.on(dash.MediaPlayer.events.TRACK_CHANGE_RENDERED, selectedTracks);
          player.on(dash.MediaPlayer.events.STREAM_INITIALIZED, () => {
            markLive(Boolean(player.isDynamic()));
            patch({
              audio: player
                .getTracksFor('audio')
                .map((track, index) => ({ index, label: track.lang || null })),
              subtitles: player
                .getTracksFor('text')
                .map((track, index) => ({ index, label: track.lang || null })),
            });
            selectedTracks();
            autoplay();
          });
          player.on(dash.MediaPlayer.events.ERROR, (event: unknown) => {
            // Clock synchronisation and subtitle failures arrive here too and are not fatal.
            const message = dashFailure(dashErrorCode(event));
            if (message === LOST) reconnect(LOST);
            else if (message) fail(message);
          });
          trackControls.current = {
            audio: (index) => {
              const track = player.getTracksFor('audio')[index];
              if (track) player.setCurrentTrack(track);
            },
            subtitle: (index) => {
              player.enableText(index >= 0);
              if (index >= 0) player.setTextTrack(index);
            },
          };
          player.initialize(element, prepared.url, false);
        } else if (prepared.kind === 'mpegts' || prepared.kind === 'flv') {
          triedMpegts = true;
          await startMpegts(prepared.kind, prepared.url);
        } else {
          element.src = prepared.url;
          releaseEngine = () => {
            element.removeAttribute('src');
            element.load();
          };
          autoplay();
        }
      } catch (error) {
        if (error instanceof BridgeError && TEMPORARY.includes(error.code))
          reconnect(errorMessage(error));
        else fail(errorMessage(error));
      }
    };
    void open();
    const visibility = () => {
      if (document.visibilityState === 'hidden' && !session?.native) element.pause();
    };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      disposed = true;
      window.clearTimeout(reopening);
      document.removeEventListener('visibilitychange', visibility);
      element.removeEventListener('play', played);
      element.removeEventListener('playing', playing);
      element.removeEventListener('ended', ended);
      element.removeEventListener('pause', paused);
      element.removeEventListener('waiting', waiting);
      element.removeEventListener('volumechange', volume);
      element.removeEventListener('error', nativeError);
      element.removeEventListener('durationchange', duration);
      element.removeEventListener('timeupdate', tick);
      element.removeEventListener('progress', tick);
      releaseEngine();
      trackControls.current = null;
      element.pause();
      element.removeAttribute('src');
      element.load();
      if (session) void api.closePlayback(session.sessionId).catch(() => undefined);
    };
  }, [video, channelId, variant, attempt]);
  const toggle = useCallback(() => {
    const element = video.current;
    if (!element) return;
    if (element.paused)
      void element.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setState((state) => ({
          ...state,
          phase: 'error',
          message: { key: 'playback.notResumed' },
        }));
      });
    else element.pause();
  }, [video]);
  const seekTo = useCallback(
    (time: number) => {
      const element = video.current;
      const seekable = element && seekableWindow(element.seekable);
      if (!seekable) return;
      element.currentTime = Math.max(seekable.start, Math.min(seekable.end - 0.2, time));
    },
    [video],
  );
  const seek = useCallback(
    (delta: number) => {
      if (video.current) seekTo(video.current.currentTime + delta);
    },
    [video, seekTo],
  );
  return {
    ...state,
    toggle,
    seek,
    seekTo,
    retry: () => setAttempt((attempt) => attempt + 1),
    mute: () => {
      if (video.current) video.current.muted = !video.current.muted;
    },
    setVolume: (level: number) => {
      const element = video.current;
      if (!element) return;
      // Silence is the mute switch: switching it off brings the last volume back.
      if (level > 0) element.volume = Math.min(1, level);
      element.muted = level <= 0;
    },
    liveEdge: () => {
      const element = video.current;
      const seekable = element && seekableWindow(element.seekable);
      if (seekable)
        element.currentTime = Math.max(
          seekable.start,
          Math.min(seekable.end, engineEdge.current?.() ?? Number.POSITIVE_INFINITY) - 1,
        );
    },
    chooseAudio: (index: number) => {
      trackControls.current?.audio(index);
      setState((state) => ({ ...state, selectedAudio: index }));
    },
    chooseSubtitle: (index: number) => {
      trackControls.current?.subtitle(index);
      setState((state) => ({ ...state, selectedSubtitle: index }));
    },
  };
}
