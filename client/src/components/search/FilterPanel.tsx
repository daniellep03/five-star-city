import type { PriceLevel } from '@five-star-city/shared';
import { RATING_OPTIONS } from '../../constants';
import styles from './controls.module.css';

export interface FilterValues {
  minimumRating: number;
  minimumReviews: number;
  price?: PriceLevel;
  openNow: boolean;
  cuisine?: string;
}

interface FilterPanelProps {
  value: FilterValues;
  onChange: (patch: Partial<FilterValues>) => void;
}

const PRICE_CHOICES: { label: string; value: PriceLevel | undefined }[] = [
  { label: 'Any', value: undefined },
  { label: '$', value: 1 },
  { label: '$$', value: 2 },
  { label: '$$$', value: 3 },
  { label: '$$$$', value: 4 },
];

/** Result filters. The minimum review count is user-editable, as required. */
export function FilterPanel({ value, onChange }: FilterPanelProps) {
  return (
    <form className={styles.filterPanel} aria-label="Filter results">
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Filters</legend>

        <div className={styles.field}>
          <label htmlFor="min-rating">Minimum rating</label>
          <select
            id="min-rating"
            value={value.minimumRating}
            onChange={(e) => onChange({ minimumRating: Number(e.target.value) })}
          >
            {RATING_OPTIONS.map((rating) => (
              <option key={rating} value={rating}>
                {rating.toFixed(1)}★ and up
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="min-reviews">Minimum reviews</label>
          <input
            id="min-reviews"
            type="number"
            min={0}
            step={5}
            value={value.minimumReviews}
            onChange={(e) => onChange({ minimumReviews: Math.max(0, Number(e.target.value) || 0) })}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="cuisine-filter">Cuisine</label>
          <input
            id="cuisine-filter"
            type="text"
            placeholder="e.g. Italian"
            value={value.cuisine ?? ''}
            onChange={(e) => onChange({ cuisine: e.target.value || undefined })}
          />
        </div>

        <fieldset className={styles.priceGroup}>
          <legend>Price</legend>
          <div className={styles.priceButtons} role="group" aria-label="Price level">
            {PRICE_CHOICES.map((choice) => {
              const active = value.price === choice.value;
              return (
                <button
                  key={choice.label}
                  type="button"
                  className={`${styles.pricePill} ${active ? styles.priceActive : ''}`}
                  aria-pressed={active}
                  onClick={() => onChange({ price: choice.value })}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={value.openNow}
            onChange={(e) => onChange({ openNow: e.target.checked })}
          />
          Open now
        </label>
      </fieldset>
    </form>
  );
}
