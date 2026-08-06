import { useState } from 'react';
import styles from './controls.module.css';

interface SearchFormProps {
  initialCity?: string;
  onSubmitCity: (city: string) => void;
  autoFocus?: boolean;
}

/** Rounded city search field. Submits a non-empty city to the parent. */
export function SearchForm({ initialCity = '', onSubmitCity, autoFocus = false }: SearchFormProps) {
  const [city, setCity] = useState(initialCity);

  return (
    <form
      role="search"
      className={styles.searchForm}
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = city.trim();
        if (trimmed) onSubmitCity(trimmed);
      }}
    >
      <label htmlFor="city-input" className="visually-hidden">
        Search restaurants by city
      </label>
      <input
        id="city-input"
        name="city"
        type="text"
        className={styles.searchInput}
        placeholder="Search a city…"
        value={city}
        onChange={(event) => setCity(event.target.value)}
        autoFocus={autoFocus}
        autoComplete="address-level2"
      />
      <button type="submit" className={styles.searchButton}>
        Search
      </button>
    </form>
  );
}
