import { createElement, useCallback, useState } from 'react';
import { mangaError } from '@nihon/api-client';
import type { MangaCard } from '@nihon/api-client';
import { CategoryPicker } from './CategoryDialogs';
import { catalogApi, reloadLibrary } from './library-store';
import { useNotice } from '../extensions/use-notice';
import { Notice } from '../extensions/common';

export function useMembership(onChange?: (id: number, inLibrary: boolean) => void) {
  const [target, setTarget] = useState<MangaCard | null>(null);
  const [busy, setBusy] = useState(false);
  const { notify, notice, dismiss } = useNotice();
  const request = useCallback(
    (manga: MangaCard) => {
      if (busy) return;
      if (!manga.inLibrary) {
        setTarget(manga);
        return;
      }
      setBusy(true);
      void catalogApi()
        .then((api) => api.setLibrary([manga.id], false))
        .then(async () => {
          onChange?.(manga.id, false);
          await reloadLibrary();
          notify(`${manga.title} removed from library.`);
        })
        .catch((cause) => notify(mangaError(cause), 'error'))
        .finally(() => setBusy(false));
    },
    [busy, onChange, notify],
  );
  const picker = target
    ? createElement(CategoryPicker, {
        title: `Add ${target.title} to library`,
        selected: target.categories.nodes
          .filter((category) => category.id !== 0)
          .map((category) => category.id),
        onClose: () => setTarget(null),
        onSave: async (ids: number[]) => {
          const api = await catalogApi();
          await api.setLibrary([target.id], true);
          try {
            await api.assignCategories([target.id], ids);
          } finally {
            onChange?.(target.id, true);
            await reloadLibrary();
          }
          notify(`${target.title} added to library.`, 'success', 'addToLibrary');
        },
      })
    : null;
  return { request, picker, busy, notice: createElement(Notice, { notice, dismiss }) };
}
