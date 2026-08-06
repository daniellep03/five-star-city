import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  InternalRatingSummary,
  ReviewInput,
  StarRating,
  UserReview,
} from '@five-star-city/shared';
import { useAuth } from '../../context/AuthContext';
import * as api from '../../services/api';
import styles from './details.module.css';

/** A tiny 1–5 star picker used for the overall and facet ratings. */
function StarPicker({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: StarRating | null;
  onChange: (v: StarRating) => void;
  required?: boolean;
}) {
  return (
    <fieldset style={{ border: 'none', margin: 0, padding: 0 }}>
      <legend style={{ fontSize: '0.85rem', fontWeight: 600, padding: 0 }}>
        {label}
        {required ? ' *' : ''}
      </legend>
      <div role="radiogroup" aria-label={label} style={{ display: 'flex', gap: '0.25rem' }}>
        {([1, 2, 3, 4, 5] as StarRating[]).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onClick={() => onChange(n)}
            style={{
              cursor: 'pointer',
              border: 'none',
              background: 'none',
              fontSize: '1.4rem',
              lineHeight: 1,
              color: value && n <= value ? 'var(--color-secondary, #B8860B)' : '#c9c9c9',
            }}
          >
            ★
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function ReviewForm({
  existing,
  onSaved,
  restaurantId,
}: {
  existing: UserReview | null;
  restaurantId: string;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [overall, setOverall] = useState<StarRating | null>(existing?.overallRating ?? null);
  const [food, setFood] = useState<StarRating | null>(existing?.foodRating ?? null);
  const [service, setService] = useState<StarRating | null>(existing?.serviceRating ?? null);
  const [atmosphere, setAtmosphere] = useState<StarRating | null>(existing?.atmosphereRating ?? null);
  const [value, setValue] = useState<StarRating | null>(existing?.valueRating ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!overall) {
      setError('Please choose an overall rating.');
      return;
    }
    setBusy(true);
    setError(null);
    const input: ReviewInput = {
      title: title.trim(),
      body: body.trim(),
      overallRating: overall,
      foodRating: food,
      serviceRating: service,
      atmosphereRating: atmosphere,
      valueRating: value,
    };
    try {
      // The server upserts one review per (user, restaurant).
      await api.createReview(restaurantId, input);
      onSaved();
    } catch {
      setError('Could not save your review. Please check the fields and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!existing) return;
    setBusy(true);
    try {
      await api.deleteReview(existing.id);
      onSaved();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      style={{
        display: 'grid',
        gap: '0.9rem',
        border: '1px solid var(--color-muted-surface)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.1rem 1.25rem',
        marginBottom: '1.5rem',
      }}
    >
      <p style={{ margin: 0, fontWeight: 600 }}>
        {existing ? 'Edit your rating' : 'Leave your rating'}
      </p>
      <StarPicker label="Overall" value={overall} onChange={setOverall} required />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem' }}>
        <StarPicker label="Food" value={food} onChange={setFood} />
        <StarPicker label="Service" value={service} onChange={setService} />
        <StarPicker label="Atmosphere" value={atmosphere} onChange={setAtmosphere} />
        <StarPicker label="Value" value={value} onChange={setValue} />
      </div>
      <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.85rem', fontWeight: 600 }}>
        Title *
        <input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          required
          style={{ padding: '0.55rem 0.7rem', font: 'inherit', border: '1px solid var(--color-muted-surface)', borderRadius: 'var(--radius-sm)' }}
        />
      </label>
      <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.85rem', fontWeight: 600 }}>
        Your review *
        <textarea
          value={body}
          maxLength={4000}
          rows={4}
          onChange={(e) => setBody(e.target.value)}
          required
          style={{ padding: '0.55rem 0.7rem', font: 'inherit', border: '1px solid var(--color-muted-surface)', borderRadius: 'var(--radius-sm)', resize: 'vertical' }}
        />
      </label>
      {error && (
        <p role="alert" style={{ color: 'var(--color-error)', margin: 0 }}>
          {error}
        </p>
      )}
      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <button
          type="submit"
          disabled={busy}
          style={{ padding: '0.55rem 1.2rem', border: 'none', borderRadius: '999px', background: 'var(--color-primary)', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
        >
          {existing ? 'Update rating' : 'Submit rating'}
        </button>
        {existing && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            style={{ padding: '0.55rem 1.2rem', border: '1px solid var(--color-error)', borderRadius: '999px', background: 'transparent', color: 'var(--color-error)', fontWeight: 600, cursor: 'pointer' }}
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

function SummaryLine({ summary }: { summary: InternalRatingSummary }) {
  if (summary.count === 0) {
    return <p className={styles.emptyNote}>No Five-Star City ratings yet — be the first.</p>;
  }
  return (
    <p style={{ margin: '0 0 1rem', fontWeight: 600 }}>
      <span style={{ color: 'var(--color-secondary, #B8860B)' }}>★ {summary.average?.toFixed(1)}</span>{' '}
      Five-Star City rating · from {summary.count} app {summary.count === 1 ? 'user' : 'users'}
    </p>
  );
}

/**
 * Internal (Five-Star City) ratings for a restaurant. Deliberately shown as its
 * own section, clearly labeled and NEVER blended with the external provider
 * rating displayed elsewhere on the page.
 */
export function InternalReviews({ restaurantId }: { restaurantId: string }) {
  const { user } = useAuth();
  const [summary, setSummary] = useState<InternalRatingSummary | null>(null);
  const [list, setList] = useState<UserReview[] | null>(null);

  async function load() {
    const res = await api.getRestaurantReviews(restaurantId);
    setSummary(res.summary);
    setList(res.reviews);
  }

  useEffect(() => {
    let cancelled = false;
    api.getRestaurantReviews(restaurantId).then((res) => {
      if (!cancelled) {
        setSummary(res.summary);
        setList(res.reviews);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [restaurantId]);

  const myReview = user ? (list ?? []).find((r) => r.reviewerId === user.id) ?? null : null;

  return (
    <div className={styles.section}>
      <h3 style={{ marginTop: 0 }}>Five-Star City ratings</h3>
      {summary && <SummaryLine summary={summary} />}

      {user ? (
        <ReviewForm
          key={myReview?.id ?? 'new'}
          existing={myReview}
          restaurantId={restaurantId}
          onSaved={load}
        />
      ) : (
        <p className={styles.emptyNote}>
          <Link to="/login">Sign in</Link> to leave your own rating and review.
        </p>
      )}

      {list && list.length > 0 && (
        <ul className={styles.reviewList}>
          {list.map((r) => (
            <li key={r.id} className={styles.reviewCard}>
              <div className={styles.reviewTop}>
                <span className={styles.reviewAuthor}>{r.authorName}</span>
                <span
                  className={styles.reviewRating}
                  role="img"
                  aria-label={`Rated ${r.overallRating} out of 5`}
                >
                  <span aria-hidden="true">★ {r.overallRating}.0</span>
                </span>
              </div>
              <p style={{ fontWeight: 600, margin: '0 0 0.25rem' }}>{r.title}</p>
              <p className={styles.reviewText}>{r.body}</p>
              <p className={styles.reviewMeta}>
                <time dateTime={r.createdAt}>{new Date(r.createdAt).toLocaleDateString()}</time> ·
                Five-Star City member
                {r.updatedAt !== r.createdAt ? ' · edited' : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
