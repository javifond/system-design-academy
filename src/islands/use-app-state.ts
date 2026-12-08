import { useStore } from '@nanostores/react';
import { useEffect, useSyncExternalStore } from 'react';
import { $state, initProgress } from '../lib/progress';
import { defaultState, type AppState } from '../lib/state-schema';

const SERVER_STATE: AppState = defaultState();
const subscribeNothing = () => () => undefined;

/** false during SSR and hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
}

/**
 * Saved progress for islands. Renders the default state until hydration finishes, so the first
 * client render matches the server HTML even when page scripts loaded progress earlier.
 */
export function useAppState(): AppState {
  const state = useStore($state);
  const hydrated = useHydrated();
  useEffect(() => {
    initProgress();
  }, []);
  return hydrated ? state : SERVER_STATE;
}
