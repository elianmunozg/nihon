import { Panel } from '@nihon/ui';
import { defaultCategoryPreferences, useCatalogPreferences } from './preferences';
import styles from './catalog.module.css';
export function CatalogSettings() {
  const settings = useCatalogPreferences();
  const defaults = settings.categories.all ?? defaultCategoryPreferences;
  return (
    <Panel className={styles.settingsPanel} label="Library and Browse settings">
      <h2>Library & Browse</h2>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={settings.hideNsfw}
          onChange={(event) => settings.setHideNsfw(event.target.checked)}
        />
        Hide NSFW sources and content in Browse
      </label>
      <p className={styles.note}>
        Mixed and adult sources are hidden. Suwayomi supplies content warnings at source level.
      </p>
      <label>
        Default cover size
        <input
          type="range"
          aria-label="Default cover size"
          min={100}
          max={260}
          step={20}
          value={defaults.gridSize}
          onChange={(event) =>
            settings.updateCategory('all', { gridSize: Number(event.target.value) })
          }
        />
        <output>{defaults.gridSize}px</output>
      </label>
      <label>
        Default display
        <select
          aria-label="Default library display"
          value={defaults.display}
          onChange={(event) =>
            settings.updateCategory('all', {
              display: event.target.value === 'cover' ? 'cover' : 'overlay',
            })
          }
        >
          <option value="overlay">Title overlay</option>
          <option value="cover">Cover only</option>
        </select>
      </label>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={settings.hideEmpty}
          onChange={(event) => settings.setHideEmpty(event.target.checked)}
        />
        Hide empty categories
      </label>
      <p className={styles.note}>
        Each category can override its layout, sort, filters and search in Library filters.
      </p>
    </Panel>
  );
}
