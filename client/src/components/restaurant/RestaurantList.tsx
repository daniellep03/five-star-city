import type { Restaurant } from '@five-star-city/shared';
import { RestaurantCard } from './RestaurantCard';
import styles from './restaurant.module.css';

interface RestaurantListProps {
  restaurants: Restaurant[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

/**
 * Renders results as a semantic list so assistive tech announces the count and
 * lets users navigate item by item.
 */
export function RestaurantList({ restaurants, selectedId, onSelect }: RestaurantListProps) {
  return (
    <ul className={styles.grid}>
      {restaurants.map((restaurant) => (
        <li key={restaurant.id}>
          <RestaurantCard
            restaurant={restaurant}
            selected={restaurant.id === selectedId}
            onSelect={onSelect}
          />
        </li>
      ))}
    </ul>
  );
}
