import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { RestaurantDetails } from '@five-star-city/shared';
import { RatingBadge } from '../restaurant/RatingBadge';
import { PriceBadge } from '../restaurant/PriceBadge';
import { FavoriteButton } from '../restaurant/FavoriteButton';
import styles from './details.module.css';

export function DetailsHero({ restaurant }: { restaurant: RestaurantDetails }) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: restaurant.name, url });
      } catch {
        /* user cancelled — no action needed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable — silently ignore */
    }
  }

  const hero = restaurant.photos[0] ?? restaurant.photoUrl;

  return (
    <div className={styles.hero}>
      {hero ? (
        <img
          src={hero}
          alt={`${restaurant.name} — ${restaurant.cuisines.join(', ')}`}
          className={styles.heroImage}
        />
      ) : (
        <div className={styles.heroFallback} aria-hidden="true" />
      )}

      <div className={styles.heroControls}>
        <button
          type="button"
          className={styles.roundButton}
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <span aria-hidden="true">←</span>
        </button>
        <div className={styles.heroControlsRight}>
          <button
            type="button"
            className={styles.roundButton}
            onClick={handleShare}
            aria-label="Share this restaurant"
          >
            <span aria-hidden="true">↗</span>
          </button>
          <FavoriteButton restaurant={restaurant} variant="floating" />
        </div>
      </div>

      {copied && (
        <p className={styles.copiedToast} role="status">
          Link copied
        </p>
      )}

      <div className={styles.heroOverlay}>
        <h1 className={styles.heroTitle}>{restaurant.name}</h1>
        <div className={styles.heroMeta}>
          <RatingBadge rating={restaurant.rating} reviewCount={restaurant.reviewCount} />
          <span className={styles.heroDot} aria-hidden="true">
            ·
          </span>
          <span>{restaurant.cuisines.join(' · ')}</span>
          {restaurant.priceLevel && (
            <>
              <span className={styles.heroDot} aria-hidden="true">
                ·
              </span>
              <PriceBadge level={restaurant.priceLevel} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
