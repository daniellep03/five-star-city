import { formatRating } from '../../utils/format';
import styles from './restaurant.module.css';

interface RatingBadgeProps {
  rating: number;
  reviewCount?: number;
}

/** Star rating chip with an accessible label (icon + count are decorative). */
export function RatingBadge({ rating, reviewCount }: RatingBadgeProps) {
  const label =
    reviewCount === undefined
      ? `Rated ${formatRating(rating)} out of 5`
      : `Rated ${formatRating(rating)} out of 5, ${reviewCount} reviews`;
  return (
    <span className={styles.ratingBadge} role="img" aria-label={label}>
      <span aria-hidden="true">★ {formatRating(rating)}</span>
      {reviewCount !== undefined && (
        <span aria-hidden="true" className={styles.reviewCount}>
          ({reviewCount.toLocaleString()})
        </span>
      )}
    </span>
  );
}
