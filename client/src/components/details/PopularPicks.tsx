import type { PopularItem } from '@five-star-city/shared';
import { DATA_SOURCE_LABELS } from '@five-star-city/shared';
import { DietaryTags } from './DietaryTags';
import styles from './details.module.css';

function formatPrice(price: number | null): string {
  return price === null ? '' : `$${price.toFixed(price % 1 === 0 ? 0 : 2)}`;
}

/**
 * "Popular Picks" — always shows each item's data source honestly. Items derived
 * from review text are labeled "Frequently mentioned in available reviews" with a
 * mention count, and are never presented as verified "most ordered" data.
 */
export function PopularPicks({ items }: { items: PopularItem[] }) {
  if (items.length === 0) {
    return (
      <div className={styles.section}>
        <p className={styles.emptyNote}>No popularity data is available for this restaurant yet.</p>
      </div>
    );
  }

  const anyDerived = items.some(
    (item) => item.source === 'review_mentions' || item.source === 'sample_demo',
  );

  return (
    <div className={styles.section}>
      {anyDerived && (
        <p className={styles.sourceLabelWarn}>
          These reflect available signals (reviews or sample data), not verified “most ordered”
          figures.
        </p>
      )}
      <ul className={styles.picksGrid}>
        {items.map((item) => (
          <li key={item.name} className={styles.pickCard}>
            <div className={styles.pickHead}>
              <span className={styles.pickName}>{item.name}</span>
              {item.price !== null && (
                <span className={styles.pickPrice}>{formatPrice(item.price)}</span>
              )}
            </div>
            {item.description && <p className={styles.pickDesc}>{item.description}</p>}
            <DietaryTags tags={item.dietaryTags} />
            <p className={styles.pickSource}>
              {DATA_SOURCE_LABELS[item.source]}
              {item.source === 'review_mentions' && item.mentionCount !== null && (
                <>
                  {' '}
                  · {item.mentionCount} {item.mentionCount === 1 ? 'mention' : 'mentions'}
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
