import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import styles from './details.module.css';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

interface TabsProps {
  tabs: TabItem[];
  idBase?: string;
}

/**
 * Accessible tabs implementing the WAI-ARIA Tabs pattern:
 * - role="tablist" / "tab" / "tabpanel" with aria-selected and aria-controls
 * - roving tabindex (only the active tab is in the tab order)
 * - Left/Right/Home/End keyboard navigation moves and activates a tab
 * Only the active panel is rendered so widgets like the map mount when shown.
 */
export function Tabs({ tabs, idBase = 'details' }: TabsProps) {
  const [activeId, setActiveId] = useState(tabs[0]?.id);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  function focusTab(id: string) {
    setActiveId(id);
    tabRefs.current[id]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((t) => t.id === activeId);
    if (index < 0) return;
    let nextIndex: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (index + 1) % tabs.length;
        break;
      case 'ArrowLeft':
        nextIndex = (index - 1 + tabs.length) % tabs.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    focusTab(tabs[nextIndex].id);
  }

  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0];

  return (
    <div className={styles.tabs}>
      <div
        role="tablist"
        aria-label="Restaurant information"
        className={styles.tablist}
        onKeyDown={onKeyDown}
      >
        {tabs.map((tab) => {
          const selected = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              role="tab"
              id={`${idBase}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${idBase}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={`${styles.tab} ${selected ? styles.tabActive : ''}`}
              onClick={() => setActiveId(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${idBase}-panel-${activeTab.id}`}
        aria-labelledby={`${idBase}-tab-${activeTab.id}`}
        tabIndex={0}
        className={styles.tabpanel}
      >
        {activeTab.content}
      </div>
    </div>
  );
}
