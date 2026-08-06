import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DetailsHero } from '../components/details/DetailsHero';
import { ShareSheet } from '../components/share/ShareSheet';
import { OrderingActions } from '../components/ordering/OrderingActions';
import { Tabs, type TabItem } from '../components/details/Tabs';
import { OverviewSection } from '../components/details/OverviewSection';
import { MenuSection } from '../components/details/MenuSection';
import { ReviewList } from '../components/details/ReviewList';
import { InternalReviews } from '../components/details/InternalReviews';
import { PopularPicks } from '../components/details/PopularPicks';
import { LocationSection } from '../components/details/LocationSection';
import { ErrorMessage } from '../components/feedback/ErrorMessage';
import { useRestaurantDetails } from '../hooks/useRestaurantDetails';
import styles from './pages.module.css';
import detailStyles from '../components/details/details.module.css';

export function RestaurantDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const state = useRestaurantDetails(id);
  const [shareOpen, setShareOpen] = useState(false);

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
    {
      id: 'reviews',
      label: 'Reviews',
      content: (
        <>
          {/* Internal Five-Star City ratings — a distinct, clearly labeled block. */}
          <InternalReviews restaurantId={restaurant.id} />
          {/* External provider excerpts — separate section, separate source. */}
          <h3 style={{ marginBottom: '0.25rem' }}>From the web</h3>
          <p style={{ margin: '0 0 0.75rem', color: 'var(--color-muted)', fontSize: '0.88rem' }}>
            External excerpts from {restaurant.provider}. Shown separately and never combined with
            Five-Star City ratings.
          </p>
          <ReviewList reviews={restaurant.reviews} />
        </>
      ),
    },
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
      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', margin: '1rem 0' }}>
        <Link
          to="/journal"
          state={{ restaurant: { id: restaurant.id, name: restaurant.name } }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.6rem 1.1rem',
            borderRadius: '999px',
            background: 'var(--color-primary)',
            color: '#fff',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          <span aria-hidden="true">❖</span> Add to Dining Journal
        </Link>
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.6rem 1.1rem',
            borderRadius: '999px',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-muted-surface)',
            color: 'inherit',
            fontWeight: 600,
            cursor: 'pointer',
            font: 'inherit',
          }}
        >
          <span aria-hidden="true">↗</span> Share
        </button>
      </div>
      <ShareSheet restaurantId={restaurant.id} isOpen={shareOpen} onClose={() => setShareOpen(false)} />
      <section aria-label="Ordering and reservations" style={{ margin: '0 0 1rem' }}>
        <h2 style={{ fontSize: '1rem', margin: '0 0 0.25rem' }}>Order or reserve</h2>
        <OrderingActions details={restaurant} />
      </section>
      <div className={detailStyles.panel}>
        <Tabs tabs={tabs} idBase={`restaurant-${restaurant.id}`} />
      </div>
    </article>
  );
}
