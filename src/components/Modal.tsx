import { type ReactNode, useEffect, useId, useRef } from 'react';
import { dpadScope } from '../hooks/useDpadScope';
import { useI18n } from '../store/language';
import { Icon } from './Icon';

export function Modal({
  title,
  className,
  children,
  onClose,
}: {
  title: string;
  className?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = dialog.current;
    element?.showModal();
    // The close button comes first in the document; people come for the choice or the main action.
    const [closeButton, ...controls] =
      element?.querySelectorAll<HTMLElement>('[data-focus]:not([disabled])') ?? [];
    const chosen = controls.find((item) => item instanceof HTMLInputElement && item.checked);
    (chosen ?? controls[0] ?? closeButton)?.focus();
    return () => {
      element?.close();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className={className ? `modal ${className}` : 'modal'}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close.current();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close.current();
        } else dpadScope(event);
      }}
    >
      <header className="modal-heading">
        <h2 id={titleId}>
          <bdi>{title}</bdi>
        </h2>
        <button
          type="button"
          data-focus
          className="icon-button"
          aria-label={t('common.closeDialog')}
          onClick={onClose}
        >
          <Icon name="close" size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
