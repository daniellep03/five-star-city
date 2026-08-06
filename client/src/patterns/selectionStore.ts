import { useCallback, useSyncExternalStore } from 'react';
import { Observable } from './observable';

/**
 * OBSERVER in action: a single source of truth for the "currently highlighted
 * restaurant". The restaurant list (cards) and the map both act as observers —
 * when a card is hovered/focused or a marker is clicked, whichever component
 * fired the change updates this subject, and every observer re-renders in sync.
 */
export interface SelectionState {
  selectedId: string | null;
}

export const selectionStore = new Observable<SelectionState>({ selectedId: null });

/** React binding for the selection subject. */
export function useSelection() {
  const state = useSyncExternalStore(
    selectionStore.subscribe,
    selectionStore.getState,
    selectionStore.getState,
  );
  const setSelectedId = useCallback((id: string | null) => {
    selectionStore.setState({ selectedId: id });
  }, []);
  return { selectedId: state.selectedId, setSelectedId };
}
