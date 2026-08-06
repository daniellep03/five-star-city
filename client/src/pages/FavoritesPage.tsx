import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Favorite } from '@five-star-city/shared';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import { RatingBadge } from '../components/restaurant/RatingBadge';
import { EmptyState } from '../components/feedback/EmptyState';
import { ErrorMessage } from '../components/feedback/ErrorMessage';
import { AccessibleModal } from '../components/AccessibleModal';
import styles from './account.module.css';

function FavoriteRow({
  favorite,
  onRemove,
}: {
  favorite: Favorite;
  onRemove: (favorite: Favorite) => void;
}) {
  const [note, setNote] = useState(favorite.note ?? '');
  const [saved, setSaved] = useState(false);
  const changed = note !== (favorite.note ?? '');

  async function saveNote() {
    await api.updateFavoriteNote(favorite.restaurantId, note.trim() || null);
    favorite.note = note.trim() || null;
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  }

  return (
    <li className={styles.favRow}>
      <div className={styles.favMain}>
        <Link to={`/restaurant/${favorite.restaurantId}`} className={styles.favName}>
          {favorite.restaurant.name}
        </Link>
        <RatingBadge
          rating={favorite.restaurant.rating}
          reviewCount={favorite.restaurant.reviewCount}
        />
        <p className={styles.favAddress}>{favorite.restaurant.address}</p>
      </div>

      <div className={styles.favNoteBlock}>
        <label htmlFor={`note-${favorite.restaurantId}`} className={styles.noteLabel}>
          Personal note
        </label>
        <textarea
          id={`note-${favorite.restaurantId}`}
          className={styles.noteInput}
          rows={2}
          value={note}
          placeholder="e.g. Ask for the corner booth"
          onChange={(e) => setNote(e.target.value)}
        />
        <div className={styles.favActions}>
          <button type="button" className={styles.noteSave} onClick={saveNote} disabled={!changed}>
            {saved ? 'Saved ✓' : 'Save note'}
          </button>
          <button type="button" className={styles.removeButton} onClick={() => onRemove(favorite)}>
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}

export function FavoritesPage() {
  const { toggleFavorite } = useAuth();
  const [list, setList] = useState<Favorite[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<Favorite | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .listFavorites()
      .then((favorites) => {
        if (!cancelled) setList(favorites);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load your favorites.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function confirmRemove() {
    const favorite = pendingRemove;
    if (!favorite) return;
    setPendingRemove(null);
    await toggleFavorite(favorite.restaurant);
    setList((prev) => prev?.filter((f) => f.restaurantId !== favorite.restaurantId) ?? null);
  }

  return (
    <div className={styles.account}>
      <h1 className={styles.accountTitle}>Your favorites</h1>

      {error && <ErrorMessage message={error} />}
      {!error && list === null && (
        <p className="visually-hidden" role="status">
          Loading your favorites…
        </p>
      )}
      {list !== null && list.length === 0 && (
        <EmptyState
          title="No favorites yet"
          message="Save a restaurant from its details page to see it here."
        />
      )}
      {list !== null && list.length > 0 && (
        <ul className={styles.favList}>
          {list.map((favorite) => (
            <FavoriteRow
              key={favorite.restaurantId}
              favorite={favorite}
              onRemove={setPendingRemove}
            />
          ))}
        </ul>
      )}

      <AccessibleModal
        isOpen={pendingRemove !== null}
        onClose={() => setPendingRemove(null)}
        title="Remove favorite?"
      >
        <p className={styles.modalText}>
          Remove <strong>{pendingRemove?.restaurant.name}</strong> from your favorites? Your note
          will be deleted too.
        </p>
        <div className={styles.modalActions}>
          <button type="button" className={styles.noteSave} onClick={() => setPendingRemove(null)}>
            Cancel
          </button>
          <button type="button" className={styles.removeButton} onClick={confirmRemove}>
            Remove
          </button>
        </div>
      </AccessibleModal>
    </div>
  );
}
