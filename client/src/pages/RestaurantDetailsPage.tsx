import { Link, useParams } from 'react-router-dom';
import { DetailsHero } from '../components/details/DetailsHero';
import { Tabs, type TabItem } from '../components/details/Tabs';
import { OverviewSection } from '../components/details/OverviewSection';
import { MenuSection } from '../components/details/MenuSection';
import { ReviewList } from '../components/details/ReviewList';
import { PopularPicks } from '../components/details/PopularPicks';
import { LocationSection } from '../components/details/LocationSection';
import { ErrorMessage } from '../components/feedback/ErrorMessage';
import { useRestaurantDetails } from '../hooks/useRestaurantDetails';
import styles from './pages.module.css';
import detailStyles from '../components/details/details.module.css';

export function RestaurantDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const state = useRestaurantDetails(id);

  if (state.status === 'loading') {
    return (
      <div className={styles.results}>
        <p className="visually-hidden" role="status">
          Loading restaurant…
        </p>
        <div className={detailStyles.heroSkeleton} aria-hidden="true" />
        <div className={detailStyles.panelSkeleton} aria-hidden="true" />
      </div>
    );
  }

  if (state.status === 'error' || !state.data) {
    return (
      <div className={styles.placeholder}>
        {state.notFound ? (
          <>
            <h1 className={styles.placeholderTitle}>Restaurant not found</h1>
            <p className={styles.placeholderMessage}>
              We couldn’t find that restaurant. It may have been removed.
            </p>
            <Link to="/" className={styles.placeholderLink}>
              ← Back to Discover
            </Link>
          </>
        ) : (
          <ErrorMessage message={state.error ?? 'Could not load this restaurant.'} />
        )}
      </div>
    );
  }

  const restaurant = state.data;
  const tabs: TabItem[] = [
    { id: 'overview', label: 'Overview', content: <OverviewSection restaurant={restaurant} /> },
    {
      id: 'menu',
      label: 'Menu',
      content: <MenuSection menu={restaurant.menu} menuUrl={restaurant.menuUrl} />,
    },
    { id: 'reviews', label: 'Reviews', content: <ReviewList reviews={restaurant.reviews} /> },
    {
      id: 'popular',
      label: 'Popular Picks',
      content: <PopularPicks items={restaurant.popularItems} />,
    },
    { id: 'location', label: 'Location', content: <LocationSection restaurant={restaurant} /> },
  ];

  return (
    <article className={detailStyles.detailsPage}>
      <DetailsHero restaurant={restaurant} />
      <div className={detailStyles.panel}>
        <Tabs tabs={tabs} idBase={`restaurant-${restaurant.id}`} />
      </div>
    </article>
  );
}
