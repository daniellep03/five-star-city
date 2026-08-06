import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { SearchHistoryEntry } from '@five-star-city/shared';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import styles from './account.module.css';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<SearchHistoryEntry[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .listSearchHistory()
      .then((entries) => {
        if (!cancelled) setHistory(entries);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className={styles.account}>
      <h1 className={styles.accountTitle}>Your profile</h1>

      {user && (
        <div className={styles.profileCard}>
          <p className={styles.profileName}>{user.displayName}</p>
          <p className={styles.profileEmail}>{user.email}</p>
          <button type="button" className={styles.removeButton} onClick={handleLogout}>
            Log out
          </button>
        </div>
      )}

      <section aria-labelledby="recent-heading" className={styles.recentSection}>
        <h2 id="recent-heading" className={styles.sectionHeading}>
          Recent searches
        </h2>
        {history === null && (
          <p className="visually-hidden" role="status">
            Loading recent searches…
          </p>
        )}
        {history !== null && history.length === 0 && (
          <p className={styles.mutedNote}>Your recent searches will appear here.</p>
        )}
        {history !== null && history.length > 0 && (
          <ul className={styles.recentList}>
            {history.map((entry) => (
              <li key={entry.id}>
                <Link to={`/search?city=${encodeURIComponent(entry.query)}`}>{entry.query}</Link>
                <span className={styles.recentDate}>
                  {new Date(entry.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
