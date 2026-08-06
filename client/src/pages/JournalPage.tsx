import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { JournalEntry, JournalEntryInput, StarRating } from '@five-star-city/shared';
import * as api from '../services/api';
import { PrivateBadge } from '../components/PrivateBadge';
import styles from './account.module.css';

/** Prefill passed from a restaurant's "Add to Dining Journal" button. */
interface JournalNavState {
  restaurant?: { id: string; name: string };
}

const EMPTY: JournalEntryInput = {
  restaurantId: '',
  restaurantName: '',
  personalRating: null,
  privateNotes: '',
  favoriteDishes: [],
  photoUrls: [],
  visitedDate: null,
  memories: '',
  tags: [],
  wouldReturn: null,
  priceNotes: '',
  atmosphereNotes: '',
};

function toList(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function JournalEntryForm({
  initial,
  editingId,
  onSaved,
  onCancel,
}: {
  initial: JournalEntryInput;
  editingId: string | null;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const [restaurantName, setRestaurantName] = useState(initial.restaurantName);
  const [restaurantId] = useState(initial.restaurantId);
  const [rating, setRating] = useState<StarRating | null>(initial.personalRating ?? null);
  const [visitedDate, setVisitedDate] = useState(initial.visitedDate ?? '');
  const [notes, setNotes] = useState(initial.privateNotes ?? '');
  const [dishes, setDishes] = useState((initial.favoriteDishes ?? []).join(', '));
  const [tags, setTags] = useState((initial.tags ?? []).join(', '));
  const [memories, setMemories] = useState(initial.memories ?? '');
  const [priceNotes, setPriceNotes] = useState(initial.priceNotes ?? '');
  const [atmosphereNotes, setAtmosphereNotes] = useState(initial.atmosphereNotes ?? '');
  const [wouldReturn, setWouldReturn] = useState<'yes' | 'no' | ''>(
    initial.wouldReturn === true ? 'yes' : initial.wouldReturn === false ? 'no' : '',
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!restaurantName.trim()) {
      setError('Please enter the restaurant name.');
      return;
    }
    setBusy(true);
    setError(null);
    const input: JournalEntryInput = {
      restaurantId: restaurantId || restaurantName.trim().toLowerCase().replace(/\s+/g, '-'),
      restaurantName: restaurantName.trim(),
      personalRating: rating,
      privateNotes: notes.trim() || null,
      favoriteDishes: toList(dishes),
      tags: toList(tags),
      memories: memories.trim() || null,
      priceNotes: priceNotes.trim() || null,
      atmosphereNotes: atmosphereNotes.trim() || null,
      visitedDate: visitedDate || null,
      wouldReturn: wouldReturn === '' ? null : wouldReturn === 'yes',
    };
    try {
      if (editingId) await api.updateJournalEntry(editingId, input);
      else await api.createJournalEntry(input);
      onSaved();
    } catch {
      setError('Could not save this entry. Please check the fields and try again.');
    } finally {
      setBusy(false);
    }
  }

  const field: React.CSSProperties = {
    padding: '0.55rem 0.7rem',
    font: 'inherit',
    border: '1px solid var(--color-muted-surface)',
    borderRadius: 'var(--radius-sm)',
    width: '100%',
    boxSizing: 'border-box',
  };
  const labelStyle: React.CSSProperties = {
    display: 'grid',
    gap: '0.3rem',
    fontSize: '0.85rem',
    fontWeight: 600,
  };

  return (
    <form
      onSubmit={submit}
      style={{
        display: 'grid',
        gap: '0.85rem',
        border: '1px solid var(--color-muted-surface)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.1rem 1.25rem',
        marginBottom: '1.5rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <p style={{ margin: 0, fontWeight: 600 }}>{editingId ? 'Edit entry' : 'New journal entry'}</p>
        <PrivateBadge />
      </div>

      <label style={labelStyle}>
        Restaurant *
        <input style={field} value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} required />
      </label>

      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <label style={{ ...labelStyle, flex: '1 1 140px' }}>
          Your rating
          <select
            style={field}
            value={rating ?? ''}
            onChange={(e) => setRating(e.target.value ? (Number(e.target.value) as StarRating) : null)}
          >
            <option value="">—</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {'★'.repeat(n)} ({n})
              </option>
            ))}
          </select>
        </label>
        <label style={{ ...labelStyle, flex: '1 1 160px' }}>
          Visit date (optional)
          <input type="date" style={field} value={visitedDate} onChange={(e) => setVisitedDate(e.target.value)} />
        </label>
        <label style={{ ...labelStyle, flex: '1 1 140px' }}>
          Would return?
          <select style={field} value={wouldReturn} onChange={(e) => setWouldReturn(e.target.value as 'yes' | 'no' | '')}>
            <option value="">—</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
      </div>

      <label style={labelStyle}>
        Private notes
        <textarea style={{ ...field, resize: 'vertical' }} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <label style={labelStyle}>
        Favorite dishes (comma-separated)
        <input style={field} value={dishes} onChange={(e) => setDishes(e.target.value)} placeholder="Uni pasta, Tiramisu" />
      </label>
      <label style={labelStyle}>
        Tags (comma-separated)
        <input style={field} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="anniversary, cozy" />
      </label>
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <label style={{ ...labelStyle, flex: '1 1 200px' }}>
          Price notes
          <input style={field} value={priceNotes} onChange={(e) => setPriceNotes(e.target.value)} />
        </label>
        <label style={{ ...labelStyle, flex: '1 1 200px' }}>
          Atmosphere notes
          <input style={field} value={atmosphereNotes} onChange={(e) => setAtmosphereNotes(e.target.value)} />
        </label>
      </div>
      <label style={labelStyle}>
        Memories
        <textarea style={{ ...field, resize: 'vertical' }} rows={2} value={memories} onChange={(e) => setMemories(e.target.value)} />
      </label>

      {error && <p role="alert" style={{ color: 'var(--color-error)', margin: 0 }}>{error}</p>}

      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <button type="submit" className={styles.noteSave} disabled={busy}>
          {editingId ? 'Save changes' : 'Add entry'}
        </button>
        {onCancel && (
          <button type="button" className={styles.removeButton} onClick={onCancel} disabled={busy} style={{ borderColor: 'var(--color-muted)', color: 'var(--color-muted)' }}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export function JournalPage() {
  const location = useLocation();
  const navState = location.state as JournalNavState | null;
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const initialForNew = useMemo<JournalEntryInput>(() => {
    if (navState?.restaurant) {
      return { ...EMPTY, restaurantId: navState.restaurant.id, restaurantName: navState.restaurant.name };
    }
    return EMPTY;
  }, [navState]);

  async function load() {
    setEntries(await api.listJournal());
  }

  useEffect(() => {
    let cancelled = false;
    api.listJournal().then((e) => {
      if (!cancelled) setEntries(e);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(id: string) {
    await api.deleteJournalEntry(id);
    setEntries((prev) => (prev ?? []).filter((e) => e.id !== id));
  }

  async function handleClearAll() {
    if (!window.confirm('Delete your entire Dining Journal? This cannot be undone.')) return;
    const res = await api.clearJournal();
    setEntries([]);
    setStatus(`Journal deleted (${res.removed} ${res.removed === 1 ? 'entry' : 'entries'}).`);
  }

  async function handleExport() {
    const data = await api.exportJournal();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dining-journal.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={styles.account}>
      <h1 className={styles.accountTitle}>My Dining Journal</h1>
      <p style={{ marginTop: '-0.5rem', marginBottom: '1rem' }}>
        <PrivateBadge label="Private — only you can see this" />
      </p>
      <p className={styles.mutedNote} style={{ marginBottom: '1.5rem' }}>
        A private record of where you've eaten — notes, dishes, and memories. Nothing here is ever
        shared, searchable, or public, and no location is stored with your entries.
      </p>

      {editing ? (
        <JournalEntryForm
          key={editing.id}
          editingId={editing.id}
          initial={editing}
          onSaved={() => {
            setEditing(null);
            load();
          }}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <JournalEntryForm key="new" editingId={null} initial={initialForNew} onSaved={load} />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '1rem 0 0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h2 className={styles.sectionHeading} style={{ margin: 0 }}>
          Your entries
        </h2>
        {entries && entries.length > 0 && (
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button type="button" className={styles.noteSave} onClick={handleExport} style={{ background: 'var(--color-secondary, #B8860B)' }}>
              Export
            </button>
            <button type="button" className={styles.removeButton} onClick={handleClearAll}>
              Delete all
            </button>
          </div>
        )}
      </div>

      {status && <p role="status" className={styles.mutedNote}>{status}</p>}
      {entries === null && <p role="status" className={styles.mutedNote}>Loading…</p>}
      {entries !== null && entries.length === 0 && (
        <p className={styles.mutedNote}>No entries yet. Add your first above.</p>
      )}

      {entries !== null && entries.length > 0 && (
        <ul className={styles.favList}>
          {entries.map((e) => (
            <li key={e.id} className={styles.favRow} style={{ gridTemplateColumns: '1fr' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '1rem', flexWrap: 'wrap' }}>
                  <span className={styles.favName} style={{ marginRight: 0 }}>{e.restaurantName}</span>
                  {e.personalRating && (
                    <span aria-label={`Your rating ${e.personalRating} out of 5`} style={{ color: 'var(--color-secondary, #B8860B)', fontWeight: 600 }}>
                      ★ {e.personalRating}.0
                    </span>
                  )}
                </div>
                {e.visitedDate && (
                  <p className={styles.favAddress} style={{ margin: '0.2rem 0 0' }}>Visited {e.visitedDate}</p>
                )}
                {e.privateNotes && <p style={{ margin: '0.5rem 0 0' }}>{e.privateNotes}</p>}
                {e.favoriteDishes.length > 0 && (
                  <p className={styles.favAddress} style={{ margin: '0.5rem 0 0' }}>
                    Dishes: {e.favoriteDishes.join(', ')}
                  </p>
                )}
                {e.tags.length > 0 && (
                  <p className={styles.favAddress} style={{ margin: '0.35rem 0 0' }}>
                    {e.tags.map((t) => `#${t}`).join(' ')}
                  </p>
                )}
                {e.wouldReturn !== null && (
                  <p className={styles.favAddress} style={{ margin: '0.35rem 0 0' }}>
                    Would return: {e.wouldReturn ? 'Yes' : 'No'}
                  </p>
                )}
                <div className={styles.favActions} style={{ marginTop: '0.75rem' }}>
                  <button type="button" className={styles.noteSave} onClick={() => setEditing(e)}>
                    Edit
                  </button>
                  <button type="button" className={styles.removeButton} onClick={() => handleDelete(e.id)} aria-label={`Delete entry for ${e.restaurantName}`}>
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
