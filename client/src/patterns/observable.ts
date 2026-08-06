/**
 * ============================================================================
 * GoF PATTERN: OBSERVER (Subject)
 * ============================================================================
 * A minimal observable "subject" that holds a piece of state and notifies any
 * number of subscribed observers when it changes. Components subscribe through
 * React's `useSyncExternalStore` (see selectionStore.ts), so a single state
 * change fans out to every subscribed view — the restaurant list, the map
 * markers, and the result header can all react to the same event without being
 * wired directly to each other.
 *
 * Methods are arrow-bound so they can be passed straight to
 * `useSyncExternalStore(subscribe, getState)`.
 * ============================================================================
 */
export class Observable<T> {
  private state: T;
  private readonly listeners = new Set<() => void>();

  constructor(initial: T) {
    this.state = initial;
  }

  /** Current snapshot. Must return a stable reference between notifications. */
  getState = (): T => this.state;

  /** Replaces state (value or updater) and notifies observers if it changed. */
  setState = (next: T | ((prev: T) => T)): void => {
    const value = typeof next === 'function' ? (next as (prev: T) => T)(this.state) : next;
    if (Object.is(value, this.state)) return;
    this.state = value;
    this.notify();
  };

  /** Registers an observer; returns an unsubscribe function. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}
