import { t, useMessages } from '@nihon/ui';
import type { FilterChangeInput, SourceFilter } from '@nihon/api-client';
import styles from './catalog.module.css';
import type { FilterValues } from './filter-values';
export function SourceFilterFields({
  definitions,
  values,
  onChange,
  prefix = '',
}: {
  definitions: readonly SourceFilter[];
  values: FilterValues;
  onChange(values: FilterValues): void;
  prefix?: string;
}) {
  useMessages();
  return (
    <div className={styles.filterFields}>
      {definitions.map((definition, position) => {
        const key = `${prefix}${position}`;
        const value = values[key];
        const update = (patch: Omit<FilterChangeInput, 'position'>) =>
          onChange({ ...values, [key]: { position, ...patch } });
        switch (definition.__typename) {
          case 'TextFilter':
            return (
              <label key={key}>
                {definition.name}
                <input
                  aria-label={definition.name}
                  value={value?.textState ?? definition.textDefault}
                  onChange={(event) => update({ textState: event.target.value })}
                />
              </label>
            );
          case 'CheckBoxFilter':
            return (
              <label key={key} className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={value?.checkBoxState ?? definition.checkBoxDefault}
                  onChange={(event) => update({ checkBoxState: event.target.checked })}
                />
                {definition.name}
              </label>
            );
          case 'SelectFilter':
            return (
              <label key={key}>
                {definition.name}
                <select
                  aria-label={definition.name}
                  value={value?.selectState ?? definition.selectDefault}
                  onChange={(event) => update({ selectState: Number(event.target.value) })}
                >
                  {definition.values.map((label, index) => (
                    <option key={index} value={index}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            );
          case 'TriStateFilter':
            return (
              <label key={key}>
                {definition.name}
                <select
                  aria-label={definition.name}
                  value={value?.triState ?? definition.triDefault}
                  onChange={(event) =>
                    update({
                      triState: event.target.value as NonNullable<FilterChangeInput['triState']>,
                    })
                  }
                >
                  <option value="IGNORE">{t('Ignore')}</option>
                  <option value="INCLUDE">{t('Include')}</option>
                  <option value="EXCLUDE">{t('Exclude')}</option>
                </select>
              </label>
            );
          case 'SortFilter': {
            const selection = value?.sortState ?? definition.sortDefault;
            return (
              <div className={styles.inlineForm} key={key}>
                <label>
                  {definition.name}
                  <select
                    aria-label={definition.name}
                    value={selection?.index ?? -1}
                    onChange={(event) => {
                      if (event.target.value === '-1') {
                        const next = { ...values };
                        delete next[key];
                        onChange(next);
                      } else
                        update({
                          sortState: {
                            index: Number(event.target.value),
                            ascending: selection?.ascending ?? true,
                          },
                        });
                    }}
                  >
                    <option value={-1}>{t('Default')}</option>
                    {definition.values.map((label, index) => (
                      <option key={index} value={index}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    aria-label={t('{{value1}} ascending', { value1: definition.name })}
                    checked={selection?.ascending ?? true}
                    onChange={(event) =>
                      update({
                        sortState: {
                          index: selection?.index ?? 0,
                          ascending: event.target.checked,
                        },
                      })
                    }
                  />
                  {t('Ascending')}
                </label>
              </div>
            );
          }
          case 'GroupFilter':
            return (
              <fieldset key={key}>
                <legend>{definition.name}</legend>
                {definition.filters ? (
                  <SourceFilterFields
                    definitions={definition.filters}
                    values={values}
                    onChange={onChange}
                    prefix={`${key}.`}
                  />
                ) : (
                  <p className={styles.note}>
                    {t('This group exceeds the supported nesting depth.')}
                  </p>
                )}
              </fieldset>
            );
          case 'HeaderFilter':
            return <h3 key={key}>{definition.name}</h3>;
          case 'SeparatorFilter':
            return <hr key={key} />;
        }
      })}
    </div>
  );
}
