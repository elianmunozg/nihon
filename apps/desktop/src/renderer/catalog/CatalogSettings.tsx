import { t, useMessages } from '@nihon/ui';
import { Panel } from '@nihon/ui';
import { defaultCategoryPreferences, useCatalogPreferences } from './preferences';
import styles from './catalog.module.css';
export function CatalogSettings() {
  useMessages();
  const settings = useCatalogPreferences();
  const defaults = settings.categories.all ?? defaultCategoryPreferences;
  return (
    <Panel className={styles.settingsPanel} label={t('Library and Browse settings')}>
      <h2>{t('Library & Browse')}</h2>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={settings.hideNsfw}
          onChange={(event) => settings.setHideNsfw(event.target.checked)}
        />
        {t('Hide NSFW sources and content in Browse')}
      </label>
      <p className={styles.note}>
        {t(
          'Mixed and adult sources are hidden. Suwayomi supplies content warnings at source level.',
        )}
      </p>
      <label>
        {t('Default cover size')}
        <input
          type="range"
          aria-label={t('Default cover size')}
          min={100}
          max={260}
          step={20}
          value={defaults.gridSize}
          onChange={(event) =>
            settings.updateCategory('all', { gridSize: Number(event.target.value) })
          }
        />
        <output>
          {defaults.gridSize}
          {t('px')}
        </output>
      </label>
      <label>
        {t('Default display')}
        <select
          aria-label={t('Default library display')}
          value={defaults.display}
          onChange={(event) =>
            settings.updateCategory('all', {
              display: event.target.value === 'cover' ? 'cover' : 'overlay',
            })
          }
        >
          <option value="overlay">{t('Title overlay')}</option>
          <option value="cover">{t('Cover only')}</option>
        </select>
      </label>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={settings.hideEmpty}
          onChange={(event) => settings.setHideEmpty(event.target.checked)}
        />
        {t('Hide empty categories')}
      </label>
      <p className={styles.note}>
        {t('Each category can override its layout, sort, filters and search in Library filters.')}
      </p>
    </Panel>
  );
}
