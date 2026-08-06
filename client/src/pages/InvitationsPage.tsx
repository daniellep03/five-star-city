import { useEffect, useState } from 'react';
import type { Invitation, InvitationInput } from '@five-star-city/shared';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import { PrivateBadge } from '../components/PrivateBadge';
import styles from './account.module.css';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function CreateForm({ onCreated }: { onCreated: () => void }) {
  const [restaurantName, setRestaurantName] = useState('');
  const [plannedDate, setPlannedDate] = useState('');
  const [plannedTime, setPlannedTime] = useState('');
  const [emails, setEmails] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const inviteeEmails = emails
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!restaurantName.trim() || !DATE_ONLY.test(plannedDate) || inviteeEmails.length === 0) {
      setError('Add a restaurant, a date, and at least one email.');
      return;
    }
    setBusy(true);
    setError(null);
    const input: InvitationInput = {
      restaurantId: restaurantName.trim().toLowerCase().replace(/\s+/g, '-'),
      restaurantName: restaurantName.trim(),
      plannedDate,
      plannedTime: plannedTime || null,
      message: message.trim() || null,
      inviteeEmails,
    };
    try {
      await api.createInvitation(input);
      setRestaurantName('');
      setPlannedDate('');
      setPlannedTime('');
      setEmails('');
      setMessage('');
      onCreated();
    } catch {
      setError('Could not create the invitation. Check the fields and try again.');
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
  const label: React.CSSProperties = { display: 'grid', gap: '0.3rem', fontSize: '0.85rem', fontWeight: 600 };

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
        <p style={{ margin: 0, fontWeight: 600 }}>Invite friends to a restaurant</p>
        <PrivateBadge label="Private — only invited people" />
      </div>
      <label style={label}>
        Restaurant *
        <input style={field} value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} required />
      </label>
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <label style={{ ...label, flex: '1 1 160px' }}>
          Date *
          <input type="date" style={field} value={plannedDate} onChange={(e) => setPlannedDate(e.target.value)} required />
        </label>
        <label style={{ ...label, flex: '1 1 120px' }}>
          Time
          <input type="time" style={field} value={plannedTime} onChange={(e) => setPlannedTime(e.target.value)} />
        </label>
      </div>
      <label style={label}>
        Invite by email (comma-separated) *
        <input style={field} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="alex@example.com, sam@example.com" required />
      </label>
      <label style={label}>
        Message
        <textarea style={{ ...field, resize: 'vertical' }} rows={2} value={message} onChange={(e) => setMessage(e.target.value)} />
      </label>
      {error && <p role="alert" style={{ color: 'var(--color-error)', margin: 0 }}>{error}</p>}
      <div>
        <button type="submit" className={styles.noteSave} disabled={busy}>
          Send invitation
        </button>
      </div>
    </form>
  );
}

export function InvitationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Invitation[] | null>(null);

  async function load() {
    setItems(await api.listInvitations());
  }

  useEffect(() => {
    let cancelled = false;
    api.listInvitations().then((i) => {
      if (!cancelled) setItems(i);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function cancel(id: string) {
    await api.cancelInvitation(id);
    load();
  }

  return (
    <div className={styles.account}>
      <h1 className={styles.accountTitle}>Invitations</h1>
      <p className={styles.mutedNote} style={{ marginTop: '-0.5rem', marginBottom: '1.5rem' }}>
        Plan a meal with friends. Invitations are private, expire after the event, and never show
        anyone's live location or travel.
      </p>

      <CreateForm onCreated={load} />

      <h2 className={styles.sectionHeading}>Your invitations</h2>
      {items === null && <p role="status" className={styles.mutedNote}>Loading…</p>}
      {items !== null && items.length === 0 && (
        <p className={styles.mutedNote}>No invitations yet.</p>
      )}
      {items !== null && items.length > 0 && (
        <ul className={styles.recentList}>
          {items.map((inv) => {
            const mine = inv.inviterId === user?.id;
            return (
              <li key={inv.id} style={{ alignItems: 'flex-start' }}>
                <span style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  <span style={{ fontWeight: 600 }}>{inv.restaurantName}</span>
                  <span className={styles.recentDate}>
                    {inv.plannedDate}
                    {inv.plannedTime ? ` · ${inv.plannedTime}` : ''} ·{' '}
                    {mine ? `You invited ${inv.inviteeEmails.length}` : `From ${inv.inviterName}`} ·{' '}
                    <strong>{inv.status}</strong>
                  </span>
                  {inv.message && <span className={styles.recentDate}>“{inv.message}”</span>}
                </span>
                {mine && inv.status === 'active' && (
                  <button type="button" className={styles.removeButton} onClick={() => cancel(inv.id)}>
                    Cancel
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
