import { Link } from 'react-router-dom';
import type { Restaurant } from '@five-star-city/shared';
import { formatRating } from '../../utils/format';
import styles from './map.module.css';

/** Content shown inside a marker's Leaflet popup. */
export function MapMarkerPopup({ restaurant }: { restaurant: Restaurant }) {
  return (
    <div className={styles.popup}>
      <p className={styles.popupName}>{restaurant.name}</p>
      <p className={styles.popupMeta}>
        <span aria-hidden="true">★ {formatRating(restaurant.rating)}</span> ·{' '}
        {restaurant.cuisines.join(', ')}
      </p>
      <Link to={`/restaurant/${restaurant.id}`} className={styles.popupButton}>
        View Details
      </Link>
    </div>
  );
}
