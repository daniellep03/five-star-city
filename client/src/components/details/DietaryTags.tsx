import type { DietaryTag } from '@five-star-city/shared';
import styles from './details.module.css';

const LABELS: Record<DietaryTag, string> = {
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
  'gluten-free': 'Gluten-free',
  spicy: 'Spicy',
};

/** Small chips for dietary attributes. Renders nothing when there are none. */
export function DietaryTags({ tags }: { tags: DietaryTag[] }) {
  if (tags.length === 0) return null;
  return (
    <ul className={styles.dietaryTags}>
      {tags.map((tag) => (
        <li
          key={tag}
          className={`${styles.dietaryTag} ${styles[`tag_${tag.replace('-', '_')}`] ?? ''}`}
        >
          {LABELS[tag]}
        </li>
      ))}
    </ul>
  );
}
