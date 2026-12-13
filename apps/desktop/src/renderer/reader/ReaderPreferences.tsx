import { t, useMessages } from '@nihon/ui';
import { Dialog } from '@nihon/ui';
import type { ReaderPreferences as Preferences } from './preferences';
import { parseReaderPreferences, useReaderSettings } from './preferences';
import { useExperience } from '../audio/preferences';
import styles from './reader.module.css';
export function ReaderPreferencesDialog({
  mangaId,
  preferences,
  onClose,
  globalOnly = false,
}: {
  mangaId: number;
  preferences: Preferences;
  onClose(): void;
  globalOnly?: boolean;
}) {
  useMessages();
  const store = useReaderSettings();
  const experience = useExperience();
  const update = (patch: Partial<Preferences>) =>
    globalOnly
      ? useReaderSettings.setState({
          global: parseReaderPreferences({ ...store.global, ...patch }),
        })
      : store.update(mangaId, patch);
  return (
    <Dialog
      open
      title={t('Reader preferences')}
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose}>
          {t('Done')}
        </button>
      }
    >
      <div className={styles.preferences}>
        <label>
          {t('Upscaling')}
          <select
            aria-label={t('Upscaling')}
            value={preferences.upscaleMode}
            onChange={(event) =>
              update({ upscaleMode: event.target.value as Preferences['upscaleMode'] })
            }
          >
            <option value="off">{t('Off')}</option>
            <option value="fast">{t('Fast')}</option>
            <option value="quality">{t('Quality')}</option>
          </select>
        </label>
        <label>
          {t('Sharpness')}
          <input
            aria-label={t('Upscale sharpness')}
            type="range"
            min={0}
            max={100}
            value={preferences.sharpness * 100}
            onChange={(event) => update({ sharpness: Number(event.target.value) / 100 })}
          />
          <output>{Math.round(preferences.sharpness * 100)}%</output>
        </label>
        <p>
          {t(
            'Visible pages use GPU shaders when available. Originals stay readable during processing.',
          )}
        </p>
        <label>
          <input type="checkbox" disabled />
          {t('AI upscaling (beta)')}
        </label>
        <p>{t('Not available in this version.')}</p>
        {!globalOnly ? (
          <label>
            <input
              type="checkbox"
              checked={Boolean(store.manga[mangaId])}
              onChange={(event) => store.override(mangaId, event.target.checked)}
            />
            {t('Use preferences only for this manga')}
          </label>
        ) : null}
        <p>
          {!globalOnly && store.manga[mangaId]
            ? t('Editing a saved copy for this manga.')
            : t('Editing global reader defaults.')}
        </p>
        <label>
          {t('Reading style')}
          <select
            aria-label={t('Reading style')}
            value={preferences.style}
            onChange={(event) => update({ style: event.target.value as Preferences['style'] })}
          >
            <option value="strip">{t('Long Strip')}</option>
            <option value="single">{t('Single Page')}</option>
            <option value="double">{t('Double Page')}</option>
            <option value="plus">{t('Double Page · first alone')}</option>
          </select>
        </label>
        <p>
          {t(
            'First alone: page 1 stands alone, followed by 2–3, 4–5. Landscape pages stand alone in both double modes.',
          )}
        </p>
        <label>
          {t('Reading direction')}
          <select
            aria-label={t('Reading direction')}
            value={preferences.direction}
            onChange={(event) =>
              update({ direction: event.target.value as Preferences['direction'] })
            }
          >
            <option value="ltr">{t('Left to Right')}</option>
            <option value="rtl">{t('Right to Left')}</option>
          </select>
        </label>
        <label>
          {t('Image fit')}
          <select
            aria-label={t('Image fit')}
            value={preferences.fitByStyle[preferences.style]}
            onChange={(event) =>
              update({
                fitByStyle: {
                  ...preferences.fitByStyle,
                  [preferences.style]: event.target.value as Preferences['fitByStyle']['single'],
                },
              })
            }
          >
            <option value="width">{t('Fit Width')}</option>
            <option value="height">{t('Fit Height')}</option>
            <option value="screen">{t('Fit Screen')}</option>
            <option value="original">{t('Original size')}</option>
          </select>
        </label>
        <label>
          {t('Top bar mode')}
          <select
            aria-label={t('Top bar mode')}
            value={preferences.bar}
            onChange={(event) => update({ bar: event.target.value as Preferences['bar'] })}
          >
            <option value="sticky">{t('Sticky · auto-hide')}</option>
            <option value="simple">{t('Simple · always visible')}</option>
          </select>
        </label>
        <label>
          {t('Image gap')}
          <input
            aria-label={t('Image gap')}
            type="range"
            min={0}
            max={64}
            step={4}
            value={preferences.gap}
            onChange={(event) => update({ gap: Number(event.target.value) })}
          />
          <output>
            {preferences.gap}
            {t('px')}
          </output>
        </label>
        <label>
          {t('Preload pages')}
          <input
            aria-label={t('Preload pages')}
            type="number"
            min={0}
            max={12}
            value={preferences.preload}
            onChange={(event) => update({ preload: Number(event.target.value) })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={preferences.dark}
            onChange={(event) => update({ dark: event.target.checked })}
          />
          {t('Dark background')}
        </label>
        <label>
          {t('Background color')}
          <input
            aria-label={t('Reader background color')}
            type="color"
            value={preferences.background}
            onChange={(event) => update({ background: event.target.value })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={preferences.pageTurnSound}
            onChange={(event) => update({ pageTurnSound: event.target.checked })}
          />
          {t('Page-turn sound')}
        </label>
        <p>{t('Uses your pack’s pageTurn effect, or cursorMove at 15% volume.')}</p>
        <label>
          <input
            type="checkbox"
            checked={preferences.autoAdvance}
            onChange={(event) => update({ autoAdvance: event.target.checked })}
          />
          {t('Auto-advance from chapter transition')}
        </label>
        <label>
          {t('Reader music volume')}
          <input
            aria-label={t('Reader music volume')}
            type="range"
            min={0}
            max={100}
            value={experience.audio.readerMusicVolume * 100}
            onChange={(event) =>
              experience.setAudio({ readerMusicVolume: Number(event.target.value) / 100 })
            }
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={experience.audio.readerMusicMuted}
            onChange={(event) => experience.setAudio({ readerMusicMuted: event.target.checked })}
          />
          {t('Mute music in reader')}
        </label>
      </div>
    </Dialog>
  );
}
