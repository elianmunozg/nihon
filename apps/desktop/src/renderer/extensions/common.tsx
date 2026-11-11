import { t, useMessages } from '@nihon/ui';
import { useState } from 'react';
import type { NihonApi } from '@nihon/api-client';
import {
  controlPrompt,
  useControls,
  Dialog,
  HelpBar,
  Icon,
  Toast,
  useFocusNavigation,
} from '@nihon/ui';
import { languageName } from './api';
import styles from './extensions.module.css';

export function MediaIcon({
  api,
  path,
  name,
}: {
  api: NihonApi | null;
  path: string;
  name: string;
}) {
  useMessages();
  const [failed, setFailed] = useState(false);
  let url: string | null = null;
  try {
    url = api?.resolveMediaUrl(path) ?? null;
  } catch {
    /* A missing icon uses original geometry. */
  }
  return (
    <div className={styles.icon}>
      {url && !failed ? (
        <img
          loading="lazy"
          decoding="async"
          src={url}
          alt={t('{{value1}} icon', { value1: name })}
          onError={() => setFailed(true)}
        />
      ) : (
        <Icon name="extensions" size={29} />
      )}
    </div>
  );
}

export function LanguageDialog({
  open,
  languages,
  selected,
  onChange,
  onClose,
}: {
  open: boolean;
  languages: readonly string[];
  selected: readonly string[];
  onChange: (languages: string[]) => void;
  onClose: () => void;
}) {
  useMessages();
  return (
    <Dialog
      open={open}
      title={t('Filter languages')}
      onClose={onClose}
      footer={
        <button type="button" className={`${styles.button} ${styles.primary}`} onClick={onClose}>
          {t('Done')}
        </button>
      }
    >
      <p className={styles.note}>
        {t('Choose any languages. No selection includes every language.')}
      </p>
      <button type="button" className={styles.button} onClick={() => onChange([])}>
        {t('All languages')}
      </button>
      <div className={styles.languageGrid}>
        {languages.map((language) => (
          <label key={language} className={styles.checkbox}>
            <input
              type="checkbox"
              aria-label={t('Language {{value1}}', { value1: languageName(language) })}
              checked={selected.includes(language)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...selected, language]
                    : selected.filter((value) => value !== language),
                )
              }
            />
            <span>
              {languageName(language)}
              <small>{language.toUpperCase()}</small>
            </span>
          </label>
        ))}
      </div>
    </Dialog>
  );
}

export function ContextHelp({ action }: { action: string }) {
  useMessages();
  const { device } = useFocusNavigation();
  const controls = useControls();
  return (
    <div className={styles.contextHelp}>
      <HelpBar />
      <span className={styles.focusedAction}>
        <kbd>{controlPrompt('confirm', device === 'gamepad', controls)}</kbd> {action}
      </span>
    </div>
  );
}

export function Notice({
  notice,
  dismiss,
}: {
  notice: { message: string; tone: 'success' | 'error' } | null;
  dismiss: () => void;
}) {
  useMessages();
  return notice ? (
    <div className={styles.notice}>
      <Toast message={notice.message} tone={notice.tone} onDismiss={dismiss} />
    </div>
  ) : null;
}
