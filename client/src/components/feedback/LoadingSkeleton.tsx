import styles from './feedback.module.css';

/** Skeleton grid shown while results load. Announced politely to screen readers. */
export function LoadingSkeleton({ count = 6 }: { count?: number }) {
  return (
    <>
      <p className="visually-hidden" role="status">
        Loading restaurants…
      </p>
      <ul className={styles.grid} aria-hidden="true">
        {Array.from({ length: count }).map((_, index) => (
          <li key={index} className={styles.skeletonCard}>
            <div className={styles.skeletonPhoto} />
            <div className={styles.skeletonLineWide} />
            <div className={styles.skeletonLine} />
          </li>
        ))}
      </ul>
    </>
  );
}
