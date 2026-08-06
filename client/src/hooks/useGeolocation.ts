import { useCallback, useState } from 'react';

/**
 * ============================================================================
 * ADVANCED WEB-PLATFORM TECHNOLOGY: Geolocation API
 * ============================================================================
 * Wraps `navigator.geolocation.getCurrentPosition` and models every outcome the
 * spec can produce so the UI can respond gracefully:
 *
 *   unsupported — the browser has no Geolocation API
 *   denied      — PERMISSION_DENIED (code 1): the user blocked location
 *   unavailable — POSITION_UNAVAILABLE (code 2): position could not be determined
 *   timeout     — TIMEOUT (code 3): the request took too long
 *
 * The caller always retains a manual city-search fallback, so denial is never a
 * dead end. API surface used: navigator.geolocation, getCurrentPosition,
 * GeolocationPosition, GeolocationPositionError, PositionOptions.
 * ============================================================================
 */
export type GeoStatus = 'idle' | 'locating' | 'success' | 'error';
export type GeoErrorCode = 'unsupported' | 'denied' | 'unavailable' | 'timeout' | 'unknown';

export interface GeoCoords {
  latitude: number;
  longitude: number;
}

export interface GeoState {
  status: GeoStatus;
  coords?: GeoCoords;
  errorCode?: GeoErrorCode;
  errorMessage?: string;
}

const MESSAGES: Record<GeoErrorCode, string> = {
  unsupported: 'Your browser does not support location. Please search by city instead.',
  denied: 'Location permission was denied. You can still search by city.',
  unavailable: 'We could not determine your location. Please search by city.',
  timeout: 'The location request timed out. Please try again or search by city.',
  unknown: 'Something went wrong getting your location. Please search by city.',
};

function mapError(error: GeolocationPositionError): GeoErrorCode {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'denied';
    case error.POSITION_UNAVAILABLE:
      return 'unavailable';
    case error.TIMEOUT:
      return 'timeout';
    default:
      return 'unknown';
  }
}

const OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 10_000,
  maximumAge: 60_000,
};

export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: 'idle' });

  const locate = useCallback((onSuccess?: (coords: GeoCoords) => void) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setState({ status: 'error', errorCode: 'unsupported', errorMessage: MESSAGES.unsupported });
      return;
    }

    setState({ status: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: GeoCoords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setState({ status: 'success', coords });
        onSuccess?.(coords);
      },
      (error) => {
        const code = mapError(error);
        setState({ status: 'error', errorCode: code, errorMessage: MESSAGES[code] });
      },
      OPTIONS,
    );
  }, []);

  return { state, locate };
}
