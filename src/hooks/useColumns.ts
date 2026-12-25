import { type RefObject, useLayoutEffect, useState } from 'react';
import { NARROW, useMediaQuery } from './useMediaQuery';
/** As many columns as fit; a phone shows narrower ones. */
export function useColumns(element: RefObject<HTMLElement | null>, wide: number, narrow: number) {
  const minimum = useMediaQuery(NARROW) ? narrow : wide;
  const [columns, setColumns] = useState(3);
  useLayoutEffect(() => {
    const target = element.current;
    if (!target) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry)
        setColumns(Math.max(1, Math.min(6, Math.floor(entry.contentRect.width / minimum))));
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [element, minimum]);
  return columns;
}
