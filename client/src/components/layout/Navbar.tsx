import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import styles from './layout.module.css';

/** Compact top header: logo (home link), plus auth-aware actions. */
export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className={styles.navbar}>
      <Link to="/" className={styles.logo} aria-label="Five-Star City home">
        <span aria-hidden="true">★</span> Five-Star City
      </Link>
      <nav aria-label="Primary" className={styles.navActions}>
        {isAuthenticated ? (
          <>
            <Link to="/favorites" className={styles.navLink}>
              Favorites
            </Link>
            <Link to="/profile" className={styles.navLink}>
              {user?.displayName ?? 'Profile'}
            </Link>
            <button type="button" className={styles.navLinkButton} onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className={styles.navLink}>
              Sign in
            </Link>
            <Link to="/register" className={styles.navLink}>
              Sign up
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
