import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LibraryFilters } from '@nihon/api-client';

export interface CategoryPreferences extends Omit<LibraryFilters, 'category'> {
  gridSize: number;
  display: 'cover' | 'overlay';
}
export const defaultCategoryPreferences: CategoryPreferences = {
  search: '',
  sort: 'title',
  unread: false,
  started: false,
  completed: false,
  downloaded: false,
  gridSize: 160,
  display: 'overlay',
};
export function parseCategoryPreferences(value: unknown): CategoryPreferences {
  if (!value || typeof value !== 'object') return { ...defaultCategoryPreferences };
  const data = value as Partial<CategoryPreferences>;
  return {
    search: typeof data.search === 'string' ? data.search.slice(0, 500) : '',
    sort: ['title', 'lastRead', 'updated', 'unread', 'added'].includes(data.sort ?? '')
      ? data.sort!
      : 'title',
    unread: data.unread === true,
    started: data.started === true,
    completed: data.completed === true,
    downloaded: data.downloaded === true,
    gridSize:
      typeof data.gridSize === 'number' && Number.isFinite(data.gridSize)
        ? Math.max(100, Math.min(260, data.gridSize))
        : 160,
    display: data.display === 'cover' ? 'cover' : 'overlay',
  };
}
interface CatalogPreferences {
  categories: Record<string, CategoryPreferences>;
  hideEmpty: boolean;
  hideNsfw: boolean;
  updateCategory(id: string, patch: Partial<CategoryPreferences>): void;
  setHideEmpty(value: boolean): void;
  setHideNsfw(value: boolean): void;
}
export const useCatalogPreferences = create<CatalogPreferences>()(
  persist(
    (set) => ({
      categories: {},
      hideEmpty: false,
      hideNsfw: true,
      updateCategory: (id, patch) =>
        set((state) => ({
          categories: {
            ...state.categories,
            [id]: parseCategoryPreferences({
              ...(state.categories[id] ?? defaultCategoryPreferences),
              ...patch,
            }),
          },
        })),
      setHideEmpty: (hideEmpty) => set({ hideEmpty }),
      setHideNsfw: (hideNsfw) => set({ hideNsfw }),
    }),
    {
      name: 'nihon-catalog-preferences-v1',
      merge: (saved, current) => {
        if (!saved || typeof saved !== 'object') return current;
        const data = saved as Partial<CatalogPreferences>;
        const categories =
          data.categories && typeof data.categories === 'object'
            ? Object.entries(data.categories)
            : [];
        return {
          ...current,
          hideEmpty: data.hideEmpty === true,
          hideNsfw: data.hideNsfw !== false,
          categories: Object.fromEntries(
            categories
              .filter(([id]) => id === 'all' || /^\d+$/.test(id))
              .map(([id, value]) => [id, parseCategoryPreferences(value)]),
          ),
        };
      },
    },
  ),
);
