import type { FilterChangeInput, SourceFilter } from '@nihon/api-client';
export type FilterValues = Record<string, FilterChangeInput>;
export function filterChanges(
  definitions: readonly SourceFilter[],
  values: FilterValues,
  prefix = '',
): FilterChangeInput[] {
  return definitions.flatMap<FilterChangeInput>((definition, position) => {
    const key = `${prefix}${position}`;
    if (definition.__typename === 'GroupFilter')
      return filterChanges(definition.filters ?? [], values, `${key}.`).map((change) => ({
        position,
        groupChange: change,
      }));
    return values[key] ? [{ ...values[key], position }] : [];
  });
}
