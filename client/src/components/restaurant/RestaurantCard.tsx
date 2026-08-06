import { Link } from 'react-router-dom';
import type { Restaurant } from '@five-star-city/shared';
import { RatingBadge } from './RatingBadge';
import { PriceBadge } from './PriceBadge';
import { formatDistance } from '../../utils/format';
import styles from './restaurant.module.css';

interface RestaurantCardProps {
  restaurant: Restaurant;
  /** Highlighted state (used when synced with a selected map marker in Phase 4). */
  selected?: boolean;
  /** Fired on hover/focus so the map can highlight the matching marker later. */
  onSelect?: (id: string) => void;
}

export function RestaurantCard({ restaurant, selected = false, onSelect }: RestaurantCardProps) {
  const distance = formatDistance(restaurant.distanceMeters);

  return (
    <Link
      to={`/restaurant/${restaurant.id}`}
      className={`${styles.card} ${selected ? styles.cardSelected : ''}`}
      onMouseEnter={() => onSelect?.(restaurant.id)}
      onFocus={() => onSelect?.(restaurant.id)}
      aria-current={selected ? 'true' : undefined}
    >
      <div className={styles.photoWrap}>
        {restaurant.photoUrl ? (
          <img
            src={restaurant.photoUrl}
            alt={`${restaurant.name} — ${restaurant.cuisines.join(', ')}`}
            loading="lazy"
            className={styles.photo}
          />
        ) : (
          <div className={styles.photoFallback} aria-hidden="true" />
        )}
        {restaurant.isOpenNow !== null && (
          <span
            className={`${styles.openTag} ${restaurant.isOpenNow ? styles.open : styles.closed}`}
          >
            {restaurant.isOpenNow ? 'Open now' : 'Closed'}
          </span>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.titleRow}>
          <h3 className={styles.name}>{restaurant.name}</h3>
          <RatingBadge rating={restaurant.rating} reviewCount={restaurant.reviewCount} />
        </div>
        <p className={styles.meta}>
          <span>{restaurant.cuisines.join(' · ')}</span>
          {restaurant.priceLevel && (
            <>
              {' '}
              · <PriceBadge level={restaurant.priceLevel} />
            </>
          )}
        </p>
        <p className={styles.address}>{restaurant.address}</p>
        {distance && <p className={styles.distance}>{distance} away</p>}
      </div>
    </Link>
  );
}
