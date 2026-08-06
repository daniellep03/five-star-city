import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PrivacySettings, PrivacySettingsUpdate } from '@five-star-city/shared';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import { PrivateBadge } from '../components/PrivateBadge';
import styles from './account.module.css';

/** Toggle rows a user CAN change (visibility rows are fixed, shown separately). */
const TOGGLES: { key: keyof PrivacySettingsUpdate; label: string; hint: string }[] = [
  { key: 'allowInvitations', label: 'Allow restaurant invitations', hint: 'Friends can invite you to meet at a restaurant.' },
  { key: 'allowFriendRequests', label: 'Allow friend requests', hint: 'Other people can send you a friend request.' },
  { key: 'allowEmailDiscovery', label: 'Allow email discovery', hint: 'Let people find you by your email address.' },
  { key: 'allowBadgeSharing', label: 'Allow badge sharing', hint: 'Enable sharing achievement badges (no location or history).' },
  { key: 'searchHistoryEnabled', label: 'Keep search history', hint: 'Store the cities you searched (never your coordinates).' },
];

export function PrivacySettingsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<PrivacySettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.getPrivacySettings().then((s) => {
      if (!cancelled) setSettings(s);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggle(key: keyof PrivacySettingsUpdate) {
    if (!settings) return;
    setSaving(true);
    setStatus(null);
    try {
      const updated = await api.updatePrivacySettings({ [key]: !settings[key] });
      setSettings(updated);
      setStatus('Saved.');
    } finally {
      setSaving(false);
    }
  }

  async function handleClearHistory() {
    const result = await api.clearSearchHistory();
    setStatus(`Search history cleared (${result.removed} removed).`);
  }

  async function handleExport() {
    const data = await api.exportAccount();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'five-star-city-account.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDeleteAccount() {
    if (!window.confirm('Permanently delete your account and all your data? This cannot be undone.')) {
      return;
    }
    await api.deleteAccount();
    logout();
    navigate('/');
  }

  return (
    <div className={styles.account}>
      <h1 className={styles.accountTitle}>Privacy</h1>
      <p className={styles.mutedNote} style={{ marginTop: '-0.5rem', marginBottom: '1.5rem' }}>
        Discover exceptional restaurants without compromising your privacy.
      </p>

      {/* Fixed-by-design rows: these can never be made public. */}
      <div className={styles.profileCard}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <p style={{ margin: 0, fontWeight: 600 }}>Dining Journal visibility</p>
            <p className={styles.mutedNote} style={{ margin: '0.2rem 0 0' }}>
              Fixed to “Only me”. Your journal can never be made public.
            </p>
          </div>
          <PrivateBadge label="Only me" />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginTop: '1rem' }}>
          <div>
            <p style={{ margin: 0, fontWeight: 600 }}>Favorites visibility</p>
            <p className={styles.mutedNote} style={{ margin: '0.2rem 0 0' }}>
              Private by default. You share a restaurant or collection only on purpose.
            </p>
          </div>
          <PrivateBadge label="Private" />
        </div>
      </div>

      <section aria-labelledby="controls-heading">
        <h2 id="controls-heading" className={styles.sectionHeading}>
          Your controls
        </h2>
        {settings === null && (
          <p role="status" className={styles.mutedNote}>
            Loading…
          </p>
        )}
        {settings && (
          <ul className={styles.recentList}>
            {TOGGLES.map((t) => (
              <li key={t.key} style={{ alignItems: 'flex-start' }}>
                <span style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 600 }}>{t.label}</span>
                  <span className={styles.recentDate}>{t.hint}</span>
                </span>
                <button
                  type="button"
                  className={styles.noteSave}
                  aria-pressed={Boolean(settings[t.key])}
                  disabled={saving}
                  onClick={() => toggle(t.key)}
                  style={{ background: settings[t.key] ? 'var(--color-primary)' : 'var(--color-muted)' }}
                >
                  {settings[t.key] ? 'On' : 'Off'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="data-heading" style={{ marginTop: '2rem' }}>
        <h2 id="data-heading" className={styles.sectionHeading}>
          Your data
        </h2>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className={styles.noteSave} onClick={handleExport} style={{ background: 'var(--color-secondary, #B8860B)' }}>
            Export account data
          </button>
          <button type="button" className={styles.removeButton} onClick={handleClearHistory}>
            Delete search history
          </button>
          <button type="button" className={styles.removeButton} onClick={handleDeleteAccount}>
            Delete account
          </button>
        </div>
        <p className={styles.mutedNote} style={{ marginTop: '0.75rem' }}>
          Deleting your account permanently removes your journal, favorites, collections, reviews,
          and invitations.
        </p>
      </section>

      {status && (
        <p role="status" className={styles.mutedNote} style={{ marginTop: '1rem' }}>
          {status}
        </p>
      )}
    </div>
  );
}
