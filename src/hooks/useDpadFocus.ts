import {
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { gridNeighbour, isDirection } from '../lib/focus';
import { readingKey } from './useDpadScope';

interface Options {
  container: RefObject<HTMLElement | null>;
  count: number;
  columns: number;
  initialIndex?: number;
  scrollTo: (index: number) => void;
  request: (index: number) => void;
  onFocus?: (index: number) => void;
  updateToken: unknown;
}
export function useDpadFocus(options: Options) {
  const active = useRef(options.initialIndex ?? 0);
  const pending = useRef(false);
  /** The focused card was replaced, and the grid keeps its place until the card is back. */
  const held = useRef(false);
  const buttons = useRef(new Map<number, HTMLButtonElement>());
  const bindings = useRef(
    new Map<number, { ref: (element: HTMLButtonElement | null) => void; onFocus: () => void }>(),
  );
  const [selected, setSelected] = useState(active.current);
  const latest = useRef(options);
  latest.current = options;
  /** Focuses the active card once it is there, unless the focus has left the grid meanwhile. */
  const settle = useCallback(() => {
    if (document.activeElement !== latest.current.container.current) held.current = false;
    const button = buttons.current.get(active.current);
    if (!button || !(pending.current || held.current)) return;
    button.focus({ preventScroll: true });
    pending.current = false;
    held.current = false;
  }, []);
  /** Chooses where the next key starts, without taking the focus. */
  const select = useCallback((index: number) => {
    active.current = index;
    setSelected(index);
  }, []);
  const focusIndex = useCallback((index: number) => {
    const current = latest.current;
    if (!current.count) return;
    const next = Math.max(0, Math.min(index, current.count - 1));
    active.current = next;
    pending.current = true;
    setSelected(next);
    current.request(next);
    current.scrollTo(next);
    const button = buttons.current.get(next);
    if (button) {
      button.focus({ preventScroll: true });
      pending.current = false;
    }
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: updateToken signals newly mounted items to focus.
  useLayoutEffect(() => {
    if (selected >= options.count && options.count > 0) {
      active.current = options.count - 1;
      setSelected(active.current);
    }
    settle();
  }, [options.updateToken, options.count, selected]);
  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const key = readingKey(event);
      if (!isDirection(key)) return;
      const current = latest.current;
      const next = gridNeighbour(active.current, current.count, current.columns, key);
      if (next !== null) {
        event.preventDefault();
        event.stopPropagation();
        focusIndex(next);
      }
    },
    [focusIndex],
  );
  const bind = (index: number) => {
    let handlers = bindings.current.get(index);
    if (!handlers) {
      const own = {
        ref: (element: HTMLButtonElement | null) => {
          if (element) {
            buttons.current.set(index, element);
            // Another channel can take this place in one step: the old card has just removed the
            // handlers. Without them every render would exchange them and drop the focus.
            bindings.current.set(index, own);
            if (active.current === index && (pending.current || held.current))
              requestAnimationFrame(settle);
          } else {
            const old = buttons.current.get(index);
            if (old && document.activeElement === old) {
              latest.current.container.current?.focus({ preventScroll: true });
              held.current = true;
            }
            buttons.current.delete(index);
            if (bindings.current.get(index) === own) bindings.current.delete(index);
          }
        },
        onFocus: () => {
          active.current = index;
          setSelected(index);
          latest.current.onFocus?.(index);
        },
      };
      handlers = own;
      bindings.current.set(index, own);
    }
    return { tabIndex: selected === index ? 0 : -1, ...handlers };
  };
  return { selected, bind, onKeyDown, focusIndex, select };
}
