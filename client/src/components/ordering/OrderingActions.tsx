import type { RestaurantDetails } from '@five-star-city/shared';
import { buildOrderingActions } from '../../utils/orderingLinks';

/**
 * Ordering & reservation actions for a restaurant. We only ever link out to the
 * restaurant's own or a labeled third-party page — the app never processes an
 * order or claims one was placed. When no ordering data exists we say so plainly.
 */
export function OrderingActions({ details }: { details: RestaurantDetails }) {
  const actions = buildOrderingActions(details);

  if (actions.length === 0) {
    return (
      <p style={{ color: 'var(--color-muted)', margin: '0.5rem 0' }}>
        Online ordering is not currently available for this restaurant.
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', margin: '0.5rem 0 0.25rem' }}>
      {actions.map((a) => (
        <a
          key={a.key}
          href={a.href}
          {...(a.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.55rem 1rem',
            borderRadius: '999px',
            border: '1px solid var(--color-muted-surface)',
            background: 'var(--color-surface)',
            color: 'inherit',
            textDecoration: 'none',
            fontWeight: 600,
            fontSize: '0.9rem',
          }}
        >
          {a.label}
          {a.thirdParty && (
            <span style={{ fontSize: '0.7rem', color: 'var(--color-muted)' }}>(third-party)</span>
          )}
          {a.external && <span aria-hidden="true">↗</span>}
        </a>
      ))}
    </div>
  );
}
