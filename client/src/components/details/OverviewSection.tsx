import type { RestaurantDetails } from '@five-star-city/shared';
import { formatDistance, formatPrice } from '../../utils/format';
import { directionsUrl, formatWeeklyHours } from '../../utils/hours';
import styles from './details.module.css';

export function OverviewSection({ restaurant }: { restaurant: RestaurantDetails }) {
  const hours = formatWeeklyHours(restaurant.hours);
  const distance = formatDistance(restaurant.distanceMeters);

  return (
    <div className={styles.section}>
      <dl className={styles.factGrid}>
        <div className={styles.fact}>
          <dt>Cuisine</dt>
          <dd>{restaurant.cuisines.join(', ')}</dd>
        </div>
        <div className={styles.fact}>
          <dt>Price</dt>
          <dd>{formatPrice(restaurant.priceLevel)}</dd>
        </div>
        <div className={styles.fact}>
          <dt>Status</dt>
          <dd>
            {restaurant.isOpenNow === null
              ? 'Hours vary'
              : restaurant.isOpenNow
                ? 'Open now'
                : 'Closed now'}
          </dd>
        </div>
        {distance && (
          <div className={styles.fact}>
            <dt>Distance</dt>
            <dd>{distance} away</dd>
          </div>
        )}
        <div className={styles.fact}>
          <dt>Address</dt>
          <dd>{restaurant.address}</dd>
        </div>
        {restaurant.phone && (
          <div className={styles.fact}>
            <dt>Phone</dt>
            <dd>
              <a href={`tel:${restaurant.phone.replace(/\s/g, '')}`}>{restaurant.phone}</a>
            </dd>
          </div>
        )}
        {restaurant.website && (
          <div className={styles.fact}>
            <dt>Website</dt>
            <dd>
              <a href={restaurant.website} target="_blank" rel="noopener noreferrer">
                Visit site ↗
              </a>
            </dd>
          </div>
        )}
      </dl>

      <div className={styles.actionRow}>
        <button type="button" className={styles.primaryAction}>
          Pickup
        </button>
        <button type="button" className={styles.secondaryAction}>
          Delivery
        </button>
        <a
          className={styles.linkButton}
          href={directionsUrl(restaurant.coordinates, restaurant.name)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Directions ↗
        </a>
      </div>

      {hours.length > 0 && (
        <div className={styles.hoursBlock}>
          <h3 className={styles.subheading}>Hours</h3>
          <table className={styles.hoursTable}>
            <tbody>
              {hours.map((day) => (
                <tr key={day.day} className={day.isToday ? styles.hoursToday : undefined}>
                  <th scope="row">{day.name}</th>
                  <td>{day.range}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
