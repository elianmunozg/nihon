import { afterEach, describe, expect, it } from 'vitest';
import { browseSourceFixture } from '../../../../../tests/support/catalog-fixtures';
import { filterChanges } from './filter-values';
import {
  defaultCategoryPreferences,
  parseCategoryPreferences,
  useCatalogPreferences,
} from './preferences';
afterEach(() => {
  localStorage.clear();
  useCatalogPreferences.setState({ categories: {}, hideNsfw: true, hideEmpty: false });
});
describe('catalog preferences and source filters', () => {
  it('persists separate category layouts, filters and the safe content default', async () => {
    useCatalogPreferences
      .getState()
      .updateCategory('1', { sort: 'unread', gridSize: 220, unread: true });
    useCatalogPreferences
      .getState()
      .updateCategory('2', { sort: 'added', gridSize: 120, display: 'cover' });
    const saved = localStorage.getItem('nihon-catalog-preferences-v1');
    expect(saved).toContain('220');
    useCatalogPreferences.setState({ categories: {} });
    localStorage.setItem('nihon-catalog-preferences-v1', saved!);
    await useCatalogPreferences.persist.rehydrate();
    expect(useCatalogPreferences.getState().categories['1']).toMatchObject({
      sort: 'unread',
      gridSize: 220,
      unread: true,
    });
    expect(useCatalogPreferences.getState().categories['2']).toMatchObject({
      sort: 'added',
      gridSize: 120,
      display: 'cover',
    });
    expect(useCatalogPreferences.getState().hideNsfw).toBe(true);
  });
  it('repairs corrupt preference values and clamps grid size', () => {
    expect(
      parseCategoryPreferences({ sort: 'invalid', gridSize: 500, unread: 'true' }),
    ).toMatchObject({ sort: 'title', gridSize: 260, unread: false });
    expect(parseCategoryPreferences(null)).toEqual(defaultCategoryPreferences);
  });
  it('serializes generated filter positions and nested groups without changing defaults', () => {
    const filters = browseSourceFixture().filters;
    expect(filterChanges(filters, {})).toEqual([]);
    expect(
      filterChanges(filters, {
        '1': { position: 1, selectState: 1 },
        '5.0': { position: 0, textState: 'Test author' },
      }),
    ).toEqual([
      { position: 1, selectState: 1 },
      { position: 5, groupChange: { position: 0, textState: 'Test author' } },
    ]);
  });
});
