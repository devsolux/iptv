import { IonContent, IonPage } from '@ionic/react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { dpadScope, readingKey } from '../hooks/useDpadScope';
import { isPreview } from '../lib/bridge';
import { useI18n } from '../store/language';
import { useUiStore } from '../store/ui';
import { Icon } from './Icon';
import { Settings } from './Settings';

const links = [
  { to: '/channels', text: 'nav.channels', icon: 'channels' },
  { to: '/guide', text: 'nav.guide', icon: 'guide' },
  { to: '/countries', text: 'nav.countries', icon: 'globe' },
  { to: '/favorites', text: 'nav.favorites', icon: 'star' },
  { to: '/sources', text: 'nav.sources', icon: 'sources' },
] as const;
export function focusNavigation() {
  const nav = document.getElementById('primary-navigation');
  nav?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
}
export function focusPageStart() {
  const start = document.getElementById('page-focus-start');
  if (!start) return;
  const typing =
    start instanceof HTMLInputElement && !['checkbox', 'radio', 'range'].includes(start.type);
  // Remote-controlled screens: entering a page must not open the on-screen keyboard.
  if (typing && !window.matchMedia('(hover: hover)').matches) {
    const scope = start.closest('.page') ?? document.getElementById('workspace');
    const next = scope?.querySelector<HTMLElement>(
      'select[data-focus]:not([disabled]), .virtual-viewport [data-focus], .guide-row button, button[data-focus]:not([disabled])',
    );
    if (next) {
      next.focus();
      return;
    }
  }
  start.focus();
}
export function Shell() {
  const { t } = useI18n();
  const [settings, setSettings] = useState(false);
  const version = useUiStore((state) => state.status?.version);
  const setAbout = useUiStore((state) => state.setAbout);
  const { pathname } = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: another page is the trigger; what had the focus may be gone with the last one.
  useEffect(() => {
    if (document.activeElement === document.body) focusNavigation();
  }, [pathname]);
  return (
    <IonPage>
      <IonContent scrollY={false} className="shell-content">
        <div className="app-layout">
          <aside className="sidebar">
            <div className="sidebar-panel">
              <p className="brand">
                <img src="/icon.png" alt="" />
                <strong>IPTV</strong>
                <small>{version}</small>
              </p>
              <nav
                id="primary-navigation"
                aria-label={t('nav.label')}
                onKeyDown={(event) => {
                  if (readingKey(event) === 'ArrowRight') {
                    event.preventDefault();
                    focusPageStart();
                  } else dpadScope(event);
                }}
              >
                {links.map((link) => (
                  <NavLink
                    data-focus
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                  >
                    <Icon name={link.icon} />
                    <span>{t(link.text)}</span>
                  </NavLink>
                ))}
                <button
                  type="button"
                  data-focus
                  className="nav-item nav-settings"
                  aria-haspopup="dialog"
                  onClick={() => setSettings(true)}
                >
                  <Icon name="settings" />
                  <span>{t('nav.settings')}</span>
                </button>
                <button
                  type="button"
                  data-focus
                  className="nav-item nav-about"
                  aria-haspopup="dialog"
                  onClick={() => setAbout(true)}
                >
                  <Icon name="info" />
                  <span>{t('menu.about')}</span>
                </button>
              </nav>
            </div>
          </aside>
          <main className="workspace" id="workspace">
            {isPreview && (
              <div className="preview-banner">{t('shell.preview', { channels: 50_000 })}</div>
            )}
            <Outlet />
          </main>
        </div>
      </IonContent>
      {settings && <Settings onClose={() => setSettings(false)} />}
    </IonPage>
  );
}
