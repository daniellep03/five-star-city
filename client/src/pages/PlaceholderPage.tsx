import { Link } from 'react-router-dom';
import styles from './pages.module.css';

interface PlaceholderPageProps {
  title: string;
  message: string;
  /** Which upcoming phase delivers this screen (shown as a small note). */
  phase?: string;
}

/**
 * Temporary page for routes delivered in later phases (Map, Favorites, Orders,
 * Profile, Restaurant details). Keeps navigation functional and accessible.
 */
export function PlaceholderPage({ title, message, phase }: PlaceholderPageProps) {
  return (
    <div className={styles.placeholder}>
      <h1 className={styles.placeholderTitle}>{title}</h1>
      <p className={styles.placeholderMessage}>{message}</p>
      {phase && <p className={styles.placeholderPhase}>Coming in {phase}.</p>}
      <Link to="/" className={styles.placeholderLink}>
        ← Back to Discover
      </Link>
    </div>
  );
}
