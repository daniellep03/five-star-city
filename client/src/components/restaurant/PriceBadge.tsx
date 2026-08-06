import type { PriceLevel } from '@five-star-city/shared';
import { formatPrice } from '../../utils/format';
import styles from './restaurant.module.css';

/** Price-level chip ($ – $$$$). Renders nothing when the level is unknown. */
export function PriceBadge({ level }: { level: PriceLevel | null }) {
  if (!level) return null;
  return (
    <span className={styles.priceBadge} role="img" aria-label={`Price level ${level} of 4`}>
      <span aria-hidden="true">{formatPrice(level)}</span>
    </span>
  );
}
