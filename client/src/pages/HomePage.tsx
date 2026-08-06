import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Restaurant } from '@five-star-city/shared';
import { SearchForm } from '../components/search/SearchForm';
import { LocationButton } from '../components/search/LocationButton';
import { RestaurantCard } from '../components/restaurant/RestaurantCard';
import { searchRestaurants } from '../services/api';
import { useGeolocation } from '../hooks/useGeolocation';
import { CATEGORY_EXAMPLES, FEATURED_CITIES } from '../constants';
import styles from './pages.module.css';

export function HomePage() {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState<Restaurant[]>([]);
  const { state: geo, locate } = useGeolocation();

  useEffect(() => {
    let cancelled = false;
    searchRestaurants({ city: 'San Francisco', sort: 'best' })
      .then((res) => {
        if (!cancelled) setFeatured(res.results.slice(0, 3));
      })
      .catch(() => {
        /* Featured strip is non-critical; ignore failures on the home screen. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function handleLocate() {
    locate((coords) => {
      navigate(`/search?latitude=${coords.latitude}&longitude=${coords.longitude}`);
    });
  }

  return (
    <div className={styles.home}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Your five-star table awaits</p>
        <h1 className={styles.heroTitle}>
          Discover only the <em>exceptional</em> — restaurants rated 4.5 to 5.0.
        </h1>
        <p className={styles.heroSubtitle}>
          We filter out the noise and show you the highest-rated tables in any city, with enough
          reviews to trust the rating.
        </p>

        <div className={styles.searchRow}>
          <SearchForm
            onSubmitCity={(city) => navigate(`/search?city=${encodeURIComponent(city)}`)}
          />
        </div>
        <div className={styles.locateRow}>
          <LocationButton onLocate={handleLocate} busy={geo.status === 'locating'} />
          {geo.status === 'error' && geo.errorMessage && (
            <p className={styles.geoError} role="alert">
              {geo.errorMessage}
            </p>
          )}
        </div>

        <p className={styles.cities}>
          Try{' '}
          {FEATURED_CITIES.map((city, index) => (
            <span key={city}>
              <Link to={`/search?city=${encodeURIComponent(city)}`}>{city}</Link>
              {index < FEATURED_CITIES.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
      </section>

      <section aria-labelledby="categories-heading" className={styles.section}>
        <h2 id="categories-heading" className={styles.sectionTitle}>
          Browse by cuisine
        </h2>
        <ul className={styles.categoryRow}>
          {CATEGORY_EXAMPLES.map((category) => (
            <li key={category.cuisine}>
              <Link
                to={`/search?cuisine=${encodeURIComponent(category.cuisine)}&city=San%20Francisco`}
                className={styles.categoryCard}
              >
                {category.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section aria-labelledby="featured-heading" className={styles.section}>
          <h2 id="featured-heading" className={styles.sectionTitle}>
            Featured in San Francisco
          </h2>
          <ul className={styles.featuredRow}>
            {featured.map((restaurant) => (
              <li key={restaurant.id}>
                <RestaurantCard restaurant={restaurant} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.noteCard}>
        <h2 className={styles.sectionTitle}>Why 4.5–5.0?</h2>
        <p className={styles.noteText}>
          A high rating only means something with enough reviews behind it. By default we show
          restaurants rated 4.5★ and up with at least 20 reviews, so a single 5-star review can’t
          outrank a consistently loved spot. You can adjust the minimum review count anytime.
        </p>
      </section>
    </div>
  );
}
