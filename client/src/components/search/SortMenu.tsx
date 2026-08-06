import type { SortOption } from '@five-star-city/shared';
import { SORT_OPTIONS } from '../../constants';
import styles from './controls.module.css';

interface SortMenuProps {
  value: SortOption;
  onChange: (sort: SortOption) => void;
}

export function SortMenu({ value, onChange }: SortMenuProps) {
  return (
    <div className={styles.sortMenu}>
      <label htmlFor="sort-select">Sort by</label>
      <select
        id="sort-select"
        value={value}
        onChange={(e) => onChange(e.target.value as SortOption)}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
