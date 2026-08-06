import { useEffect, useState } from 'react';
import type { SharePayload } from '@five-star-city/shared';
import { AccessibleModal } from '../AccessibleModal';
import * as api from '../../services/api';

/**
 * Share sheet for a restaurant. Before anything is shared it shows a PREVIEW of
 * exactly what will be included — only public restaurant information, never the
 * user's location, journal, notes, or favorites. Uses the Web Share API when
 * available, with copy-link / email / text fallbacks.
 */
export function ShareSheet({
  restaurantId,
  isOpen,
  onClose,
}: {
  restaurantId: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [payload, setPayload] = useState<SharePayload | null>(null);
  const [copied, setCopied] = useState(false);
  const canWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!isOpen) return;
    setPayload(null);
    setCopied(false);
    let cancelled = false;
    api.getSharePayload(restaurantId).then((p) => {
      if (!cancelled) setPayload(p);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, restaurantId]);

  async function webShare() {
    if (!payload) return;
    try {
      await navigator.share({
        title: payload.name,
        text: payload.shareText,
        url: payload.publicUrl,
      });
    } catch {
      /* user cancelled the native share sheet */
    }
  }

  async function copyLink() {
    if (!payload) return;
    await navigator.clipboard.writeText(payload.shareText);
    setCopied(true);
  }

  const btn: React.CSSProperties = {
    padding: '0.6rem 1.1rem',
    borderRadius: '999px',
    border: '1px solid var(--color-muted-surface)',
    background: 'var(--color-surface)',
    font: 'inherit',
    cursor: 'pointer',
  };

  return (
    <AccessibleModal isOpen={isOpen} onClose={onClose} title="Share this restaurant">
      <p style={{ color: 'var(--color-muted)', marginTop: 0 }}>
        Only this restaurant's public information is shared — never your location, journal, notes,
        or favorites.
      </p>

      {!payload ? (
        <p role="status">Preparing…</p>
      ) : (
        <>
          <div
            style={{
              border: '1px solid var(--color-muted-surface)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.85rem 1rem',
              background: 'var(--color-muted-surface, #f5f5f5)',
              whiteSpace: 'pre-wrap',
              fontSize: '0.9rem',
              marginBottom: '1rem',
            }}
          >
            {payload.shareText}
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {canWebShare && (
              <button type="button" onClick={webShare} style={{ ...btn, background: 'var(--color-primary)', color: '#fff', border: 'none' }}>
                Share…
              </button>
            )}
            <button type="button" onClick={copyLink} style={btn}>
              {copied ? 'Copied ✓' : 'Copy link'}
            </button>
            <a
              href={`mailto:?subject=${encodeURIComponent(payload.name)}&body=${encodeURIComponent(payload.shareText)}`}
              style={{ ...btn, textDecoration: 'none', color: 'inherit' }}
            >
              Email
            </a>
            <a
              href={`sms:?&body=${encodeURIComponent(payload.shareText)}`}
              style={{ ...btn, textDecoration: 'none', color: 'inherit' }}
            >
              Text
            </a>
          </div>
        </>
      )}

      <div style={{ marginTop: '1.25rem', textAlign: 'right' }}>
        <button type="button" onClick={onClose} style={btn}>
          Done
        </button>
      </div>
    </AccessibleModal>
  );
}
