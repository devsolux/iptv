import { type RefObject, useLayoutEffect } from 'react';
/**
 * Tells the style sheet how much room a scrollbar takes, so that the list ends where the filters
 * and the time axis above it end. macOS and Windows can show scrollbars that take room.
 */
export function useScrollbarSpace(element: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const target = element.current;
    if (!target) return;
    const observer = new ResizeObserver(() =>
      target.style.setProperty('--scrollbar', `${target.offsetWidth - target.clientWidth}px`),
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [element]);
}
