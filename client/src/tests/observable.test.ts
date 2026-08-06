import { describe, it, expect, vi } from 'vitest';
import { Observable } from '../patterns/observable';

describe('Observable (Observer pattern)', () => {
  it('notifies all subscribers when state changes', () => {
    const store = new Observable({ selectedId: null as string | null });
    const observerA = vi.fn();
    const observerB = vi.fn();
    store.subscribe(observerA);
    store.subscribe(observerB);

    store.setState({ selectedId: 'aurelia' });

    expect(observerA).toHaveBeenCalledTimes(1);
    expect(observerB).toHaveBeenCalledTimes(1);
    expect(store.getState().selectedId).toBe('aurelia');
  });

  it('does not notify when the value is unchanged', () => {
    const same = { selectedId: 'x' };
    const store = new Observable(same);
    const observer = vi.fn();
    store.subscribe(observer);

    store.setState(same); // Object.is equal → no notification
    expect(observer).not.toHaveBeenCalled();
  });

  it('stops notifying after unsubscribe', () => {
    const store = new Observable({ selectedId: null as string | null });
    const observer = vi.fn();
    const unsubscribe = store.subscribe(observer);

    store.setState({ selectedId: 'a' });
    unsubscribe();
    store.setState({ selectedId: 'b' });

    expect(observer).toHaveBeenCalledTimes(1);
  });

  it('supports updater functions', () => {
    const store = new Observable({ count: 0 });
    store.setState((prev) => ({ count: prev.count + 1 }));
    expect(store.getState().count).toBe(1);
  });
});
