import { useMemo, useState } from 'react';
import type { Review } from '@five-star-city/shared';
import { formatRating } from '../../utils/format';
import styles from './details.module.css';

type ReviewSort = 'newest' | 'highest' | 'lowest';

function sortReviews(reviews: Review[], sort: ReviewSort): Review[] {
  const copy = [...reviews];
  switch (sort) {
    case 'highest':
      return copy.sort((a, b) => b.rating - a.rating);
    case 'lowest':
      return copy.sort((a, b) => a.rating - b.rating);
    case 'newest':
    default:
      return copy.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }
}

/**
 * Shows only the review excerpts the provider returns (no scraping), with a
 * source label and a link to the original when available.
 */
export function ReviewList({ reviews }: { reviews: Review[] }) {
  const [sort, setSort] = useState<ReviewSort>('newest');
  const sorted = useMemo(() => sortReviews(reviews, sort), [reviews, sort]);

  if (reviews.length === 0) {
    return (
      <div className={styles.section}>
        <p className={styles.emptyNote}>No reviews are available for this restaurant yet.</p>
      </div>
    );
  }

  return (
    <div className={styles.section}>
      <div className={styles.reviewHeader}>
        <p className={styles.emptyNote}>
          Showing available review excerpts from the data provider.
        </p>
        <div className={styles.sortInline}>
          <label htmlFor="review-sort">Sort</label>
          <select
            id="review-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as ReviewSort)}
          >
            <option value="newest">Newest</option>
            <option value="highest">Highest rating</option>
            <option value="lowest">Lowest rating</option>
          </select>
        </div>
      </div>

      <ul className={styles.reviewList}>
        {sorted.map((review) => (
          <li key={review.id} className={styles.reviewCard}>
            <div className={styles.reviewTop}>
              <span className={styles.reviewAuthor}>{review.author}</span>
              <span
                className={styles.reviewRating}
                role="img"
                aria-label={`Rated ${formatRating(review.rating)} out of 5`}
              >
                <span aria-hidden="true">★ {formatRating(review.rating)}</span>
              </span>
            </div>
            <p className={styles.reviewText}>{review.text}</p>
            <p className={styles.reviewMeta}>
              <time dateTime={review.date}>{new Date(review.date).toLocaleDateString()}</time> ·{' '}
              {review.sourceUrl ? (
                <a href={review.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {review.source} ↗
                </a>
              ) : (
                review.source
              )}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
