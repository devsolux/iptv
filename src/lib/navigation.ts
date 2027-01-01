import type { NavigateFunction } from 'react-router';

/** Back to the page that opened this one; the first page of a start has none before it. */
export function leavePage(navigate: NavigateFunction): void {
  if (typeof window.history.state?.idx === 'number' && window.history.state.idx > 0) navigate(-1);
  else navigate('/channels', { replace: true });
}
