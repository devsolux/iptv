import { IonSpinner } from '@ionic/react';
import type { ReactNode } from 'react';
import type { Text } from '../lib/i18n/catalog';
import { useI18n } from '../store/language';
export function Loading({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div className="feedback" role="status">
      <IonSpinner name="crescent" />
      <p>{label ?? t('common.loading')}</p>
    </div>
  );
}
export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-mark" aria-hidden="true">
        TV
      </div>
      <h2>{title}</h2>
      <div className="muted">{children}</div>
    </div>
  );
}
export function ErrorNotice({ message, onRetry }: { message: Text; onRetry?: () => void }) {
  const { t, text } = useI18n();
  return (
    <div className="error-notice" role="alert">
      <p>{text(message)}</p>
      {onRetry && (
        <button type="button" data-focus className="button secondary" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}
