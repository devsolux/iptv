import { IonApp } from '@ionic/react';
import { isTauri } from '@tauri-apps/api/core';
import {
  Component,
  type ErrorInfo,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useState,
} from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { About } from './components/About';
import { ErrorNotice, Loading } from './components/Feedback';
import { Modal } from './components/Modal';
import { Shell } from './components/Shell';
import { api, errorMessage, isPreview } from './lib/bridge';
import type { Text } from './lib/i18n/catalog';
import ChannelsPage from './pages/ChannelsPage';
import { useI18n } from './store/language';
import { useUiStore } from './store/ui';

const GuidePage = lazy(() => import('./pages/GuidePage'));
const CountriesPage = lazy(() => import('./pages/CountriesPage'));
const SourcesPage = lazy(() => import('./pages/SourcesPage'));
const PlayerPage = lazy(() => import('./pages/PlayerPage'));

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* Do not log application state or credentials. */
  }
  render() {
    if (this.state.failed)
      return (
        <div className="startup-feedback">
          <ErrorNotice message={{ key: 'app.crashed' }} onRetry={() => window.location.reload()} />
        </div>
      );
    return this.props.children;
  }
}
const invalidate = () => useUiStore.getState().invalidate();
const openAbout = () => useUiStore.getState().setAbout(true);
const closeAbout = () => useUiStore.getState().setAbout(false);
/** `handler` has to be the same function each time, or it is registered again. */
function useNativeEvent(name: string, handler: () => void) {
  useEffect(() => {
    if (!isTauri()) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void import('@tauri-apps/api/event')
      .then(({ listen }) => listen(name, handler))
      .then((stop) => {
        if (disposed) stop();
        else unlisten = stop;
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [name, handler]);
}
function NavigationLifecycle() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [exit, setExit] = useState(false);
  const [error, setError] = useState<Text | null>(null);
  useEffect(() => {
    function back() {
      // The menu bar can open a second dialog, which comes later in the document.
      const dialog = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].pop();
      if (dialog) {
        dialog.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        return;
      }
      const active = document.activeElement;
      if (
        (active instanceof HTMLInputElement &&
          !['checkbox', 'radio', 'range'].includes(active.type)) ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement
      ) {
        // A remote's Back first leaves the field and its on-screen keyboard.
        active.blur();
        return;
      }
      if (location.pathname === '/channels') setExit(true);
      else if (location.pathname.startsWith('/play/')) {
        const returnTo: unknown = location.state?.returnTo;
        navigate(
          typeof returnTo === 'string' &&
            ['/channels', '/guide', '/favorites', '/countries'].includes(returnTo)
            ? returnTo
            : '/channels',
          { replace: true },
        );
      } else if (typeof window.history.state?.idx === 'number' && window.history.state.idx > 0)
        navigate(-1);
      else navigate('/channels', { replace: true });
    }
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        back();
      }
    };
    window.addEventListener('iptv-native-back', back);
    window.addEventListener('keydown', keyboard);
    return () => {
      window.removeEventListener('iptv-native-back', back);
      window.removeEventListener('keydown', keyboard);
    };
  }, [location.pathname, location.state, navigate]);
  useEffect(() => {
    const resume = () => {
      if (document.visibilityState === 'visible') invalidate();
    };
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, []);
  useNativeEvent('catalogue-changed', invalidate);
  useNativeEvent('open-about', openAbout);
  async function close() {
    try {
      await api.exit();
    } catch (error) {
      setError(errorMessage(error));
    }
  }
  return exit ? (
    <Modal title={t('exit.title')} onClose={() => setExit(false)}>
      <p>{t(isPreview ? 'exit.preview' : 'exit.message')}</p>
      {error && <ErrorNotice message={error} />}
      <div className="modal-actions">
        <button
          type="button"
          data-focus
          className="button secondary"
          onClick={() => setExit(false)}
        >
          {t('exit.stay')}
        </button>
        <button
          type="button"
          data-focus
          className="button primary"
          disabled={isPreview}
          onClick={() => void close()}
        >
          {t('exit.close')}
        </button>
      </div>
    </Modal>
  ) : null;
}
function ApplicationRoutes() {
  const status = useUiStore((state) => state.status);
  const about = useUiStore((state) => state.about);
  return (
    <>
      <NavigationLifecycle />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<Shell />}>
            <Route path="/channels" element={<ChannelsPage />} />
            <Route path="/favorites" element={<ChannelsPage favoritesOnly />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/countries" element={<CountriesPage />} />
            <Route path="/sources" element={<SourcesPage />} />
          </Route>
          <Route path="/play/:channelId" element={<PlayerPage />} />
          <Route path="*" element={<Navigate to="/channels" replace />} />
        </Routes>
      </Suspense>
      {about && status && <About status={status} onClose={closeAbout} />}
    </>
  );
}
export default function App() {
  const { t } = useI18n();
  const status = useUiStore((s) => s.status);
  const [error, setError] = useState<Text | null>(null);
  const [attempt, setAttempt] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt is the retry trigger, not a value the effect reads.
  useEffect(() => {
    let active = true;
    void api
      .status()
      .then((status) => {
        if (active) {
          useUiStore.getState().setStatus(status);
          setError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) setError(errorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  return (
    <IonApp>
      <ErrorBoundary>
        {!status ? (
          <div className="startup-feedback">
            {error ? (
              <ErrorNotice message={error} onRetry={() => setAttempt((attempt) => attempt + 1)} />
            ) : (
              <Loading label={t('app.opening')} />
            )}
          </div>
        ) : (
          <HashRouter>
            <ApplicationRoutes />
          </HashRouter>
        )}
      </ErrorBoundary>
    </IonApp>
  );
}
