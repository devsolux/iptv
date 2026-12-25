import { IonSpinner } from '@ionic/react';
import type { ReactNode } from 'react';
import type { Text } from '../lib/i18n/catalog';
import { useI18n } from '../store/language';
import { Icon } from './Icon';
export function Loading({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div className="feedback" role="status">
      <IonSpinner name="lines" />
      <p>{label ?? t('common.loading')}</p>
    </div>
  );
}
export function Empty({
  title,
  icon = 'channels',
  children,
}: {
  title: string;
  icon?: Parameters<typeof Icon>[0]['name'];
  children: ReactNode;
}) {
  return (
    <div className="empty-state">
      <Icon name={icon} size={56} />
      <h2>{title}</h2>
      <div className="muted">{children}</div>
    </div>
  );
}
export function ErrorNotice({ message, onRetry }: { message: Text; onRetry?: () => void }) {
  const { t, text } = useI18n();
  return (
    <div className="error-notice" role="alert">
      <Icon name="warning" />
      <p>{text(message)}</p>
      {onRetry && (
        <button type="button" data-focus className="button secondary" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}
