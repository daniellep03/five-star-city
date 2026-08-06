import styles from './feedback.module.css';

interface EmptyStateProps {
  title?: string;
  message?: string;
}

/** Friendly "no results" state, announced as a status region. */
export function EmptyState({
  title = 'No 4.5★+ restaurants found',
  message = 'Try a different city, broaden your cuisine, or lower the minimum number of reviews.',
}: EmptyStateProps) {
  return (
    <div className={styles.stateBox} role="status">
      <p className={styles.stateIcon} aria-hidden="true">
        ✦
      </p>
      <h2 className={styles.stateTitle}>{title}</h2>
      <p className={styles.stateMessage}>{message}</p>
    </div>
  );
}
