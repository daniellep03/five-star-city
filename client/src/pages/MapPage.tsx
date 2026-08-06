import { useNavigate } from 'react-router-dom';
import { SearchForm } from '../components/search/SearchForm';
import { LocationButton } from '../components/search/LocationButton';
import { useGeolocation } from '../hooks/useGeolocation';
import styles from './pages.module.css';

/**
 * Entry point for the Map section. Picks a location, then opens the results
 * page directly in map view (?view=map). The full interactive map lives in the
 * results page so map and list share one source of truth.
 */
export function MapPage() {
  const navigate = useNavigate();
  const { state: geo, locate } = useGeolocation();

  return (
    <div className={styles.placeholder}>
      <h1 className={styles.placeholderTitle}>Explore on the map</h1>
      <p className={styles.placeholderMessage}>
        Search a city or use your location to see 4.5★+ restaurants on an interactive map.
      </p>
      <div className={styles.searchRow}>
        <SearchForm
          autoFocus
          onSubmitCity={(city) => navigate(`/search?city=${encodeURIComponent(city)}&view=map`)}
        />
      </div>
      <div className={styles.locateRow}>
        <LocationButton
          busy={geo.status === 'locating'}
          onLocate={() =>
            locate((coords) =>
              navigate(
                `/search?latitude=${coords.latitude}&longitude=${coords.longitude}&view=map`,
              ),
            )
          }
        />
        {geo.status === 'error' && geo.errorMessage && (
          <p className={styles.geoError} role="alert">
            {geo.errorMessage}
          </p>
        )}
      </div>
    </div>
  );
}
