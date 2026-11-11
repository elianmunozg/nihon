import { t, useMessages } from '@nihon/ui';
import { useState } from 'react';
import {
  DEFAULT_CONTROLS,
  GAMEPAD_DEFAULTS,
  KEY_BINDINGS,
  Panel,
  keyboardChord,
  saveControls,
  shortcutConflict,
  useControls,
} from '@nihon/ui';
import type { BindingId } from '@nihon/ui';
import styles from './settings.module.css';

export function ControlsSettings() {
  useMessages();
  const config = useControls();
  const [capturing, setCapturing] = useState<BindingId | null>(null),
    [error, setError] = useState<string | null>(null);
  return (
    <Panel label={t('Control settings')} className={styles.section}>
      <h2>{t('Controls')}</h2>
      <p>
        {t(
          'Choose a shortcut, then press the new key combination. Conflicts are checked within the same context and against global shortcuts. Native Tab and text editing remain available.',
        )}
      </p>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
      <div className={styles.bindings}>
        {KEY_BINDINGS.map(([id, label, scope]) => (
          <label key={id}>
            {t(label)} <small>({t(scope)})</small>
            <button
              type="button"
              data-binding-capture={capturing === id ? 'true' : undefined}
              aria-label={t('Rebind {{value1}}', { value1: label })}
              onClick={() => {
                setCapturing(id);
                setError(null);
              }}
              onBlur={() => setCapturing(null)}
              onKeyDown={(event) => {
                if (capturing !== id) return;
                event.preventDefault();
                event.stopPropagation();
                if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) return;
                const chord = keyboardChord(event),
                  conflict = shortcutConflict(config.keyboard, id, chord);
                if (conflict) {
                  setError(
                    t('Shortcut conflicts with {{value1}}.', {
                      value1: KEY_BINDINGS.find((entry) => entry[0] === conflict)![1],
                    }),
                  );
                  return;
                }
                saveControls({ ...config, keyboard: { ...config.keyboard, [id]: chord } });
                setCapturing(null);
                setError(null);
              }}
            >
              {capturing === id ? t('Press a key…') : config.keyboard[id]}
            </button>
          </label>
        ))}
      </div>
      <h3>{t('Gamepad mapping')}</h3>
      <p>
        {t(
          'Standard button indices: A 0, B 1, X 2, Y 3, bumpers 4/5, triggers 6/7 and D-pad 12–15. Reassigning an occupied button swaps the two actions.',
        )}
      </p>
      <div className={styles.bindings}>
        {(Object.keys(GAMEPAD_DEFAULTS) as Array<keyof typeof GAMEPAD_DEFAULTS>).map((action) => (
          <label key={action}>
            {action}
            <select
              aria-label={t('Gamepad {{value1}}', { value1: action })}
              value={config.gamepad[action]}
              onChange={(event) => {
                const index = Number(event.target.value),
                  other = (
                    Object.keys(config.gamepad) as Array<keyof typeof GAMEPAD_DEFAULTS>
                  ).find((key) => key !== action && config.gamepad[key] === index);
                saveControls({
                  ...config,
                  gamepad: {
                    ...config.gamepad,
                    ...(other ? { [other]: config.gamepad[action] } : {}),
                    [action]: index,
                  },
                });
              }}
            >
              {Array.from({ length: 32 }, (_, index) => (
                <option key={index} value={index}>
                  {index}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <label>
        {t('Stick deadzone')}
        <input
          aria-label={t('Stick deadzone')}
          type="range"
          min={10}
          max={95}
          value={config.deadzone * 100}
          onChange={(event) =>
            saveControls({ ...config, deadzone: Number(event.target.value) / 100 })
          }
        />
        <output>{Math.round(config.deadzone * 100)}%</output>
      </label>
      <label>
        {t('Repeat sensitivity')}
        <input
          aria-label={t('Repeat sensitivity')}
          type="range"
          min={50}
          max={200}
          value={config.sensitivity * 100}
          onChange={(event) =>
            saveControls({ ...config, sensitivity: Number(event.target.value) / 100 })
          }
        />
        <output>{config.sensitivity.toFixed(2)}×</output>
      </label>
      <button
        type="button"
        onClick={() => {
          saveControls(DEFAULT_CONTROLS);
          setError(null);
          setCapturing(null);
        }}
      >
        {t('Restore control defaults')}
      </button>
    </Panel>
  );
}
