/**
 * A small, reusable "Private — only you can see this" indicator. Used wherever
 * the user adds owner-only content (collections, journal entries, notes) so the
 * privacy guarantee is visible in the interface, not just in the backend.
 */
export function PrivateBadge({ label = 'Private — only you can see this' }: { label?: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        fontSize: '0.78rem',
        fontWeight: 600,
        color: 'var(--color-ink, #172D3D)',
        background: 'rgba(23, 45, 61, 0.06)',
        border: '1px solid rgba(23, 45, 61, 0.15)',
        borderRadius: '999px',
        padding: '0.2rem 0.6rem',
      }}
    >
      <span aria-hidden="true">🔒</span>
      {label}
    </span>
  );
}
