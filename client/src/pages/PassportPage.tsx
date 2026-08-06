import { useEffect, useState } from 'react';
import type { Badge, BadgeShareCard, Passport } from '@five-star-city/shared';
import * as api from '../services/api';
import { PrivateBadge } from '../components/PrivateBadge';
import styles from './account.module.css';

function BadgeTile({
  badge,
  earned,
  onShare,
}: {
  badge: Badge;
  earned: boolean;
  onShare: (id: string) => void;
}) {
  return (
    <li
      style={{
        listStyle: 'none',
        border: '1px solid var(--color-muted-surface)',
        borderRadius: 'var(--radius-lg)',
        padding: '1rem',
        opacity: earned ? 1 : 0.5,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.4rem',
      }}
    >
      <span style={{ fontSize: '2rem' }} aria-hidden="true">
        {badge.emoji}
      </span>
      <span style={{ fontWeight: 600 }}>{badge.name}</span>
      <span className={styles.recentDate}>{badge.description}</span>
      {earned ? (
        <button type="button" className={styles.noteSave} onClick={() => onShare(badge.id)} style={{ marginTop: '0.4rem' }}>
          Share
        </button>
      ) : (
        <span className={styles.recentDate}>Not earned yet</span>
      )}
    </li>
  );
}

export function PassportPage() {
  const [passport, setPassport] = useState<Passport | null>(null);
  const [catalog, setCatalog] = useState<Badge[]>([]);
  const [shareCard, setShareCard] = useState<BadgeShareCard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.getPassport(), api.listBadgeCatalog()]).then(([p, c]) => {
      if (!cancelled) {
        setPassport(p);
        setCatalog(c);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const earnedIds = new Set((passport?.badges ?? []).map((b) => b.id));

  async function handleShare(id: string) {
    setError(null);
    try {
      setShareCard(await api.shareBadge(id));
    } catch {
      setError('Could not share that badge. Check that badge sharing is on in Privacy.');
    }
  }

  return (
    <div className={styles.account}>
      <h1 className={styles.accountTitle}>Passport</h1>
      <p style={{ marginTop: '-0.5rem', marginBottom: '1rem' }}>
        <PrivateBadge label="Private — only you can see this" />
      </p>

      {passport && (
        <div className={styles.profileCard} style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
          <div>
            <p className={styles.profileName} style={{ fontSize: '1.8rem' }}>{passport.totalEntries}</p>
            <p className={styles.recentDate}>Restaurants logged</p>
          </div>
          <div>
            <p className={styles.profileName} style={{ fontSize: '1.8rem' }}>{passport.fiveStarCount}</p>
            <p className={styles.recentDate}>Perfect ratings</p>
          </div>
          <div>
            <p className={styles.profileName} style={{ fontSize: '1.8rem' }}>{passport.badgesEarned}</p>
            <p className={styles.recentDate}>Badges earned</p>
          </div>
        </div>
      )}

      <h2 className={styles.sectionHeading}>Badges</h2>
      <p className={styles.mutedNote} style={{ marginBottom: '1rem' }}>
        Shared badges show only the achievement — never restaurants, dates, or location.
      </p>

      {shareCard && (
        <div role="status" style={{ border: '1px dashed var(--color-secondary, #B8860B)', borderRadius: 'var(--radius-lg)', padding: '1rem', marginBottom: '1rem' }}>
          <p style={{ margin: 0, fontWeight: 600 }}>
            {shareCard.emoji} {shareCard.name}
          </p>
          <p className={styles.recentDate} style={{ margin: '0.2rem 0 0' }}>
            {shareCard.description}
            {shareCard.username ? ` · ${shareCard.username}` : ''} · {shareCard.app}
          </p>
          <p className={styles.recentDate} style={{ marginTop: '0.4rem' }}>
            This is exactly what gets shared — no location or history.
          </p>
        </div>
      )}
      {error && <p role="alert" style={{ color: 'var(--color-error)' }}>{error}</p>}

      <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '1rem', padding: 0, margin: 0 }}>
        {catalog.map((b) => (
          <BadgeTile key={b.id} badge={b} earned={earnedIds.has(b.id)} onShare={handleShare} />
        ))}
      </ul>
    </div>
  );
}
