import { useCallback, useSyncExternalStore } from 'react';
/** Where the tab bar replaces the sidebar; app.css repeats this width. */
export const NARROW = '(max-width: 720px)';
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (changed: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
