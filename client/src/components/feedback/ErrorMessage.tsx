import styles from './feedback.module.css';

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

/** Error state announced assertively (role="alert") with an optional retry. */
export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div className={`${styles.stateBox} ${styles.errorBox}`} role="alert">
      <p className={styles.stateIcon} aria-hidden="true">
        !
      </p>
      <h2 className={styles.stateTitle}>Something went wrong</h2>
      <p className={styles.stateMessage}>{message}</p>
      {onRetry && (
        <button type="button" className={styles.retryButton} onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
