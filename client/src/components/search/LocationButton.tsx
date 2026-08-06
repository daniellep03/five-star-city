import styles from './controls.module.css';

interface LocationButtonProps {
  onLocate: () => void;
  busy?: boolean;
}

/**
 * "Find Restaurants Near Me" trigger. The actual Geolocation API call and its
 * full permission/error handling live in the caller (robust hook added in
 * Phase 4). This component stays presentational and accessible.
 */
export function LocationButton({ onLocate, busy = false }: LocationButtonProps) {
  return (
    <button
      type="button"
      className={styles.locationButton}
      onClick={onLocate}
      disabled={busy}
      aria-busy={busy}
    >
      <span aria-hidden="true">📍</span>
      {busy ? 'Locating…' : 'Find Restaurants Near Me'}
    </button>
  );
}
