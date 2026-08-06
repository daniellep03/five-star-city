import type { RestaurantDetails } from '@five-star-city/shared';
import { RestaurantMap } from '../map/RestaurantMap';
import { directionsUrl } from '../../utils/hours';
import styles from './details.module.css';

/** Location tab: address, an interactive mini-map, and a directions link. */
export function LocationSection({ restaurant }: { restaurant: RestaurantDetails }) {
  return (
    <div className={styles.section}>
      <p className={styles.address}>{restaurant.address}</p>
      <div className={styles.miniMap}>
        <RestaurantMap restaurants={[restaurant]} center={restaurant.coordinates} />
      </div>
      <a
        className={styles.linkButton}
        href={directionsUrl(restaurant.coordinates, restaurant.name)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Get directions ↗
      </a>
    </div>
  );
}
