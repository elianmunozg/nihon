import { Panel } from '@nihon/ui';
import { useExtensionPreferences } from './preferences';
import styles from './extensions.module.css';

export function ExtensionTrustSettings() {
  const acknowledged = useExtensionPreferences((state) => state.trustAcknowledged);
  const setAcknowledged = useExtensionPreferences((state) => state.setTrustAcknowledged);
  return (
    <Panel className={styles.trustSettings} label="Extension trust settings">
      <h2>Extension safety</h2>
      <p className={styles.note}>Extensions are third-party code. Use repositories you trust.</p>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={!acknowledged}
          onChange={(event) => setAcknowledged(!event.target.checked)}
        />
        Ask before installing an extension
      </label>
    </Panel>
  );
}
