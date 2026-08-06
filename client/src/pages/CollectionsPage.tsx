import { useEffect, useState } from 'react';
import type { FavoriteCollection } from '@five-star-city/shared';
import { SUGGESTED_COLLECTIONS } from '@five-star-city/shared';
import * as api from '../services/api';
import { PrivateBadge } from '../components/PrivateBadge';
import styles from './account.module.css';

export function CollectionsPage() {
  const [collections, setCollections] = useState<FavoriteCollection[] | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.listCollections().then((c) => {
      if (!cancelled) setCollections(c);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function create(collectionName: string) {
    const trimmed = collectionName.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      const created = await api.createCollection(trimmed);
      setCollections((prev) => [created, ...(prev ?? [])]);
      setName('');
    } catch {
      setError('That name is already taken, or something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    await api.deleteCollection(id);
    setCollections((prev) => (prev ?? []).filter((c) => c.id !== id));
  }

  const existingNames = new Set((collections ?? []).map((c) => c.name.toLowerCase()));

  return (
    <div className={styles.account}>
      <h1 className={styles.accountTitle}>Collections</h1>
      <p style={{ marginTop: '-0.5rem', marginBottom: '1rem' }}>
        <PrivateBadge label="Private — only you can see these" />
      </p>
      <p className={styles.mutedNote} style={{ marginBottom: '1.5rem' }}>
        Group favorites into private lists. Sharing a collection is always a separate,
        deliberate choice — nothing here is public.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          create(name);
        }}
        style={{ display: 'flex', gap: '0.6rem', marginBottom: '1rem', flexWrap: 'wrap' }}
      >
        <label htmlFor="collection-name" className="visually-hidden">
          New collection name
        </label>
        <input
          id="collection-name"
          className={styles.noteInput}
          placeholder="New collection name"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          style={{ flex: '1 1 220px' }}
        />
        <button type="submit" className={styles.noteSave} disabled={busy || !name.trim()}>
          Create
        </button>
      </form>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {SUGGESTED_COLLECTIONS.filter((s) => !existingNames.has(s.toLowerCase())).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => create(s)}
            disabled={busy}
            style={{
              border: '1px solid var(--color-muted-surface)',
              background: 'var(--color-surface)',
              borderRadius: '999px',
              padding: '0.35rem 0.85rem',
              cursor: 'pointer',
              font: 'inherit',
            }}
          >
            + {s}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" style={{ color: 'var(--color-error)' }}>
          {error}
        </p>
      )}

      {collections === null && (
        <p role="status" className={styles.mutedNote}>
          Loading…
        </p>
      )}
      {collections !== null && collections.length === 0 && (
        <p className={styles.mutedNote}>No collections yet. Create one above to get started.</p>
      )}
      {collections !== null && collections.length > 0 && (
        <ul className={styles.recentList}>
          {collections.map((c) => (
            <li key={c.id}>
              <span style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 600 }}>{c.name}</span>
                <span className={styles.recentDate}>
                  {c.restaurantIds.length} {c.restaurantIds.length === 1 ? 'place' : 'places'}
                </span>
              </span>
              <button
                type="button"
                className={styles.removeButton}
                onClick={() => remove(c.id)}
                aria-label={`Delete ${c.name}`}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
