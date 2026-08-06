import { Link } from 'react-router-dom';
import styles from './layout.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <p className={styles.footerText}>
        Five-Star City shows only restaurants rated 4.5–5.0 stars.{' '}
        <Link to="/about">How rankings & data work</Link>
      </p>
    </footer>
  );
}
