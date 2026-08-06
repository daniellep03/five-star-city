import styles from './controls.module.css';

export type ViewMode = 'list' | 'map' | 'split';

interface ViewToggleProps {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
  /** Split view is hidden on small screens; the parent decides availability. */
  allowSplit?: boolean;
}

const OPTIONS: { mode: ViewMode; label: string }[] = [
  { mode: 'list', label: 'List' },
  { mode: 'map', label: 'Map' },
  { mode: 'split', label: 'Split' },
];

export function ViewToggle({ value, onChange, allowSplit = true }: ViewToggleProps) {
  const options = allowSplit ? OPTIONS : OPTIONS.filter((o) => o.mode !== 'split');
  return (
    <div className={styles.viewToggle} role="group" aria-label="Result view">
      {options.map((option) => (
        <button
          key={option.mode}
          type="button"
          aria-pressed={value === option.mode}
          className={`${styles.viewButton} ${value === option.mode ? styles.viewActive : ''}`}
          onClick={() => onChange(option.mode)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
