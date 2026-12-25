import { useSyncExternalStore } from 'react';
import { routerStore } from '../router/store';
import type { RouterData } from '../router/types';

/** Subscribe to the ROUTER prototype store document. */
export function useRouterData(): RouterData {
  return useSyncExternalStore(routerStore.subscribe, routerStore.getSnapshot, routerStore.getSnapshot);
}
