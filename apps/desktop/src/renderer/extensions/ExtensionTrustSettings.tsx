import { t, useMessages } from '@nihon/ui';
import { Panel } from '@nihon/ui';
import { useExtensionPreferences } from './preferences';
import styles from './extensions.module.css';

export function ExtensionTrustSettings() {
  useMessages();
  const acknowledged = useExtensionPreferences((state) => state.trustAcknowledged);
  const setAcknowledged = useExtensionPreferences((state) => state.setTrustAcknowledged);
  return (
    <Panel className={styles.trustSettings} label={t('Extension trust settings')}>
      <h2>{t('Extension safety')}</h2>
      <p className={styles.note}>
        {t('Extensions are third-party code. Use repositories you trust.')}
      </p>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={!acknowledged}
          onChange={(event) => setAcknowledged(!event.target.checked)}
        />
        {t('Ask before installing an extension')}
      </label>
    </Panel>
  );
}
