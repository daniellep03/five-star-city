import { NavLink } from 'react-router-dom';
import styles from './layout.module.css';

interface NavItem {
  to: string;
  label: string;
  icon: string;
}

const ITEMS: NavItem[] = [
  { to: '/', label: 'Discover', icon: '⌕' },
  { to: '/map', label: 'Map', icon: '⌖' },
  { to: '/favorites', label: 'Favorites', icon: '♥' },
  { to: '/journal', label: 'Journal', icon: '❖' },
  { to: '/profile', label: 'Profile', icon: '☺' },
];

/**
 * Floating rounded bottom navigation. The active item sits on a champagne
 * circle, but the accessible current state is conveyed by aria-current (set by
 * NavLink), never by color alone.
 */
export function BottomNav() {
  return (
    <nav className={styles.bottomNav} aria-label="Sections">
      <ul className={styles.bottomNavList}>
        {ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                isActive
                  ? `${styles.bottomNavLink} ${styles.bottomNavActive}`
                  : styles.bottomNavLink
              }
            >
              <span className={styles.bottomNavIcon} aria-hidden="true">
                {item.icon}
              </span>
              <span className={styles.bottomNavLabel}>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
