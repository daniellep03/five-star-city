import type { Menu } from '@five-star-city/shared';
import { DATA_SOURCE_LABELS } from '@five-star-city/shared';
import { DietaryTags } from './DietaryTags';
import styles from './details.module.css';

interface MenuSectionProps {
  menu: Menu | null;
  menuUrl: string | null;
}

function formatItemPrice(price: number | null): string {
  return price === null ? '' : `$${price.toFixed(price % 1 === 0 ? 0 : 2)}`;
}

/**
 * Menu with honest fallbacks:
 * - No menu data → a clear message plus a link to the official menu if we have one.
 * - Menu present → items with prices and dietary tags, and a visible source label
 *   (e.g. "Sample data (demo)") so demo data is never mistaken for verified data.
 */
export function MenuSection({ menu, menuUrl }: MenuSectionProps) {
  if (!menu || menu.categories.length === 0) {
    return (
      <div className={styles.section}>
        <p className={styles.emptyNote}>
          Menu information isn’t available for this restaurant yet.
        </p>
        {menuUrl && (
          <a className={styles.linkButton} href={menuUrl} target="_blank" rel="noopener noreferrer">
            View the official menu ↗
          </a>
        )}
      </div>
    );
  }

  const isSample = menu.source === 'sample_demo';

  return (
    <div className={styles.section}>
      <p className={`${styles.sourceLabel} ${isSample ? styles.sourceLabelWarn : ''}`}>
        {DATA_SOURCE_LABELS[menu.source]}
        {isSample && ' — for demonstration; replace with the provider’s menu when available.'}
      </p>

      {menu.categories.map((category) => (
        <section key={category.name} className={styles.menuCategory}>
          <h3 className={styles.menuCategoryTitle}>{category.name}</h3>
          <ul className={styles.menuList}>
            {category.items.map((item) => (
              <li key={item.id} className={styles.menuItem}>
                <div className={styles.menuItemHead}>
                  <span className={styles.menuItemName}>{item.name}</span>
                  {item.price !== null && (
                    <span className={styles.menuItemPrice}>{formatItemPrice(item.price)}</span>
                  )}
                </div>
                {item.description && <p className={styles.menuItemDesc}>{item.description}</p>}
                <DietaryTags tags={item.dietaryTags} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {menuUrl && (
        <a className={styles.linkButton} href={menuUrl} target="_blank" rel="noopener noreferrer">
          View the full menu ↗
        </a>
      )}
    </div>
  );
}
