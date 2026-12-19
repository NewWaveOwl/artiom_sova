import { useSyncExternalStore } from 'react';

const query =
  typeof window === 'undefined'
    ? null
    : window.matchMedia(
        '(any-pointer: coarse), (max-width: 700px), (max-height: 520px)',
      );

export const compactScreen = () => !!query?.matches;
function subscribe(update) {
  query.addEventListener('change', update);
  return () => query.removeEventListener('change', update);
}
export function useCompactScreen() {
  return useSyncExternalStore(subscribe, compactScreen, () => false);
}
