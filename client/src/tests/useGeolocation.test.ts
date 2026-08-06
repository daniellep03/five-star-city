import { describe, it, expect, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useGeolocation } from '../hooks/useGeolocation';

type SuccessFn = (position: { coords: { latitude: number; longitude: number } }) => void;
type ErrorFn = (error: {
  code: number;
  PERMISSION_DENIED: number;
  POSITION_UNAVAILABLE: number;
  TIMEOUT: number;
}) => void;

function setGeolocation(impl: ((success: SuccessFn, error: ErrorFn) => void) | undefined): void {
  if (impl) {
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: impl },
      configurable: true,
    });
  } else {
    // Fully remove the property so `'geolocation' in navigator` is false.
    Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true });
    delete (navigator as { geolocation?: unknown }).geolocation;
  }
}

const ERR = { PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 };

afterEach(() => setGeolocation(undefined));

describe('useGeolocation (advanced platform tech: Geolocation API)', () => {
  it('reports success and calls back with coordinates', () => {
    setGeolocation((success) => success({ coords: { latitude: 12, longitude: 34 } }));
    const { result } = renderHook(() => useGeolocation());
    let received: { latitude: number; longitude: number } | undefined;
    act(() => result.current.locate((coords) => (received = coords)));
    expect(result.current.state.status).toBe('success');
    expect(received).toEqual({ latitude: 12, longitude: 34 });
  });

  it('maps PERMISSION_DENIED to a "denied" error', () => {
    setGeolocation((_s, error) => error({ code: 1, ...ERR }));
    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.locate());
    expect(result.current.state.status).toBe('error');
    expect(result.current.state.errorCode).toBe('denied');
  });

  it('maps TIMEOUT to a "timeout" error', () => {
    setGeolocation((_s, error) => error({ code: 3, ...ERR }));
    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.locate());
    expect(result.current.state.errorCode).toBe('timeout');
  });

  it('reports "unsupported" when the API is missing', () => {
    setGeolocation(undefined);
    const { result } = renderHook(() => useGeolocation());
    act(() => result.current.locate());
    expect(result.current.state.errorCode).toBe('unsupported');
  });
});
