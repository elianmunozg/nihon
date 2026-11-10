import { useState } from 'react';
import type { NihonApi } from '@nihon/api-client';
import { Dialog, HelpBar, Icon, Toast, useFocusNavigation } from '@nihon/ui';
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
          alt={`${name} icon`}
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
  return (
    <Dialog
      open={open}
      title="Filter languages"
      onClose={onClose}
      footer={
        <button type="button" className={`${styles.button} ${styles.primary}`} onClick={onClose}>
          Done
        </button>
      }
    >
      <p className={styles.note}>Choose any languages. No selection includes every language.</p>
      <button type="button" className={styles.button} onClick={() => onChange([])}>
        All languages
      </button>
      <div className={styles.languageGrid}>
        {languages.map((language) => (
          <label key={language} className={styles.checkbox}>
            <input
              type="checkbox"
              aria-label={`Language ${languageName(language)}`}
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
  const { device } = useFocusNavigation();
  return (
    <div className={styles.contextHelp}>
      <HelpBar />
      <span className={styles.focusedAction}>
        <kbd>{device === 'gamepad' ? 'A' : '↵'}</kbd> {action}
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
  return notice ? (
    <div className={styles.notice}>
      <Toast message={notice.message} tone={notice.tone} onDismiss={dismiss} />
    </div>
  ) : null;
}
