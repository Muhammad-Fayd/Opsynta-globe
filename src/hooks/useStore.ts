import { useSyncExternalStore } from 'react';
import { store } from '../services/store';
import type { AppData, UndoAction } from '../types';

/** Subscribe React components to the store document. */
export function useAppData(): AppData {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

/** Subscribe to the undo stack (for the undo toast). */
export function useUndoStack(): UndoAction[] {
  return useSyncExternalStore(store.subscribeUndo, store.getUndoSnapshot, store.getUndoSnapshot);
}
