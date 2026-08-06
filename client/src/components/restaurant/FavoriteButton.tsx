import { useNavigate } from 'react-router-dom';
import type { Restaurant } from '@five-star-city/shared';
import { useAuth } from '../../context/AuthContext';
import styles from './restaurant.module.css';

interface FavoriteButtonProps {
  restaurant: Restaurant;
  variant?: 'floating' | 'inline';
}

/**
 * Save-to-favorites heart with a subtle pop animation. Reads/writes through the
 * auth context (persisted per user). Unauthenticated users are sent to /login.
 * Accessible: real <button>, aria-pressed reflects state, label changes.
 */
export function FavoriteButton({ restaurant, variant = 'inline' }: FavoriteButtonProps) {
  const navigate = useNavigate();
  const { isAuthenticated, isFavorite, toggleFavorite } = useAuth();
  const favorite = isFavorite(restaurant.id);

  function handleClick() {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/restaurant/${restaurant.id}` } });
      return;
    }
    void toggleFavorite(restaurant);
  }

  return (
    <button
      type="button"
      className={`${styles.favoriteButton} ${variant === 'floating' ? styles.favoriteFloating : ''} ${
        favorite ? styles.favoriteActive : ''
      }`}
      aria-pressed={favorite}
      aria-label={favorite ? 'Remove from favorites' : 'Save to favorites'}
      onClick={handleClick}
    >
      <span aria-hidden="true" className={styles.favoriteHeart}>
        {favorite ? '♥' : '♡'}
      </span>
      {variant === 'inline' && <span>{favorite ? 'Saved' : 'Save'}</span>}
    </button>
  );
}
