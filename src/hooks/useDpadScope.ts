import type { KeyboardEvent } from 'react';
import { isDirection, readingArrow } from '../lib/focus';

/** The pressed key in reading direction, which can differ between parts of a page. */
export function readingKey(event: KeyboardEvent<HTMLElement>): string {
  const target = event.target instanceof Element ? event.target : event.currentTarget;
  const row = target.parentElement ?? target;
  return readingArrow(event.key, getComputedStyle(row).direction === 'rtl');
}
/** Text fields use Left and Right themselves. */
const isTyping = (target: EventTarget) =>
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLInputElement && !['checkbox', 'radio', 'range'].includes(target.type));
/** Whether this key should leave a page for the sidebar: Left on a control that is the first one. */
export function leavesPage(event: KeyboardEvent<HTMLElement>): boolean {
  return (
    event.target === document.activeElement &&
    event.target instanceof HTMLElement &&
    event.currentTarget.querySelector('[data-focus]:not([disabled])') === event.target &&
    !isTyping(event.target) &&
    !(event.altKey || event.ctrlKey || event.metaKey) &&
    readingKey(event) === 'ArrowLeft'
  );
}
/** Linear navigation for bounded toolbars/forms. Grid/guide handlers own their own arrows. */
export function dpadScope(event: KeyboardEvent<HTMLElement>): void {
  if (
    event.defaultPrevented ||
    !isDirection(event.key) ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return;
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (
    target instanceof HTMLInputElement &&
    !['checkbox', 'radio', 'range'].includes(target.type) &&
    (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
  )
    return;
  if (target instanceof HTMLTextAreaElement) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') return;
    const before = target.value.slice(0, target.selectionStart);
    const after = target.value.slice(target.selectionEnd);
    if (event.key === 'ArrowUp' && before.includes('\n')) return;
    if (event.key === 'ArrowDown' && after.includes('\n')) return;
  }
  if (target instanceof HTMLSelectElement && (event.key === 'ArrowUp' || event.key === 'ArrowDown'))
    return;
  const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-focus]')].filter(
    (element) =>
      !element.hasAttribute('disabled') &&
      !element.closest('[hidden]') &&
      element.getClientRects().length > 0,
  );
  const index = controls.findIndex((element) => element === target || element.contains(target));
  const key = readingKey(event);
  const increment = key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1;
  const next = controls[index + increment];
  if (next) {
    event.preventDefault();
    event.stopPropagation();
    next.focus();
  } else if (target instanceof HTMLInputElement && target.type === 'radio') {
    // Arrows only move the focus: the browser would wrap around and select the first option.
    event.preventDefault();
  }
}
