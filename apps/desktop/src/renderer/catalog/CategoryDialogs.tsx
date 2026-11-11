import { t, useMessages } from '@nihon/ui';
import { useEffect, useState } from 'react';
import type { LibraryCategory } from '@nihon/api-client';
import { mangaError } from '@nihon/api-client';
import { Dialog } from '@nihon/ui';
import { useAudioExperience } from '../audio/experience-context';
import { catalogApi, reloadLibrary, useLibrarySnapshot } from './library-store';
import styles from './catalog.module.css';

export function CategoryPicker({
  title = 'Choose categories',
  selected = [],
  onSave,
  onClose,
}: {
  title?: string;
  selected?: number[];
  onSave(ids: number[]): Promise<void>;
  onClose(): void;
}) {
  useMessages();
  const snapshot = useLibrarySnapshot();
  const [categories, setCategories] = useState<LibraryCategory[]>(snapshot?.categories ?? []);
  const [checked, setChecked] = useState(selected);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { play } = useAudioExperience();
  useEffect(() => {
    const controller = new AbortController();
    void catalogApi()
      .then((api) => api.base.listCategories(controller.signal))
      .then((value) => {
        if (!controller.signal.aborted) {
          setCategories(value.nodes);
          setChecked((current) =>
            current.filter((id) => value.nodes.some((category) => category.id === id)),
          );
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(mangaError(cause));
          play('error');
        }
      });
    return () => controller.abort();
  }, [play]);
  async function create() {
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const api = await catalogApi();
      const category = await api.createCategory(name);
      setCategories((current) => [...current, category]);
      setChecked((current) => [...current, category.id]);
      setName('');
      await reloadLibrary();
      play('success');
    } catch (cause) {
      setError(mangaError(cause));
      play('error');
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSave(checked.filter((id) => categories.some((category) => category.id === id)));
      onClose();
    } catch (cause) {
      setError(mangaError(cause));
      play('error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      title={title}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <>
          <button type="button" className={styles.button} disabled={busy} onClick={onClose}>
            {t('Cancel')}
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.primary}`}
            disabled={busy}
            onClick={() => void save()}
          >
            {busy ? t('Saving…') : t('Save categories')}
          </button>
        </>
      }
    >
      <p className={styles.note}>
        {t('Choose one or more categories. No custom category uses the server’s Default category.')}
      </p>
      <div className={styles.categoryChoices}>
        {categories
          .filter((category) => !category.isDefaultCategory)
          .map((category) => (
            <label key={category.id}>
              <input
                type="checkbox"
                aria-label={t('Category {{value1}}', { value1: category.name })}
                checked={checked.includes(category.id)}
                disabled={busy}
                onChange={(event) =>
                  setChecked((current) =>
                    event.target.checked
                      ? [...current, category.id]
                      : current.filter((id) => id !== category.id),
                  )
                }
              />
              {category.name}
            </label>
          ))}
      </div>
      <form
        className={styles.inlineForm}
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
      >
        <input
          aria-label={t('New category name')}
          value={name}
          maxLength={100}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('New category name')}
        />
        <button type="submit" className={styles.button} disabled={busy || !name.trim()}>
          {t('Create category')}
        </button>
      </form>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </Dialog>
  );
}

export function CategoryManager({ onClose }: { onClose(): void }) {
  useMessages();
  const snapshot = useLibrarySnapshot();
  const { play } = useAudioExperience();
  const categories = [...(snapshot?.categories ?? [])].sort((a, b) => a.order - b.order);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function act(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
      await reloadLibrary();
      play('success');
    } catch (cause) {
      setError(mangaError(cause));
      play('error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      title={t('Manage categories')}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <button type="button" className={styles.button} disabled={busy} onClick={onClose}>
          {t('Done')}
        </button>
      }
    >
      <p className={styles.note}>
        {t(
          'Deleting a category keeps its manga in your library. The built-in Default category cannot be renamed, moved or deleted.',
        )}
      </p>
      <div className={styles.categoryList}>
        {categories.map((category, index) => (
          <div key={category.id} className={styles.categoryRow}>
            {category.isDefaultCategory ? (
              <strong>{category.name}</strong>
            ) : (
              <>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const value = String(
                      new FormData(event.currentTarget).get('name') ?? '',
                    ).trim();
                    if (value)
                      void act(async () => {
                        await (await catalogApi()).renameCategory(category.id, value);
                      });
                  }}
                >
                  <input
                    aria-label={t('Rename {{value1}}', { value1: category.name })}
                    name="name"
                    defaultValue={category.name}
                    maxLength={100}
                    required
                  />
                  <button type="submit" className={styles.button} disabled={busy}>
                    {t('Rename')}
                  </button>
                </form>
                <button
                  type="button"
                  className={styles.button}
                  aria-label={t('Move {{value1}} up', { value1: category.name })}
                  disabled={busy || index === 0 || categories[index - 1]?.isDefaultCategory}
                  onClick={() =>
                    void act(async () => {
                      await (await catalogApi()).reorderCategory(category.id, index - 1);
                    })
                  }
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.button}
                  aria-label={t('Move {{value1}} down', { value1: category.name })}
                  disabled={busy || index === categories.length - 1}
                  onClick={() =>
                    void act(async () => {
                      await (await catalogApi()).reorderCategory(category.id, index + 1);
                    })
                  }
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={`${styles.button} ${styles.danger}`}
                  aria-label={t('Delete {{value1}}', { value1: category.name })}
                  disabled={busy}
                  onClick={() =>
                    void act(async () => {
                      await (await catalogApi()).deleteCategory(category.id);
                    })
                  }
                >
                  {t('Delete')}
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      <form
        className={styles.inlineForm}
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim())
            void act(async () => {
              await (await catalogApi()).createCategory(name);
              setName('');
            });
        }}
      >
        <input
          aria-label={t('New category name')}
          value={name}
          maxLength={100}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('New category name')}
        />
        <button type="submit" className={styles.button} disabled={busy || !name.trim()}>
          {t('Create category')}
        </button>
      </form>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </Dialog>
  );
}
