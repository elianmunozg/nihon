import { Dialog } from '@nihon/ui';
import type { ReaderPreferences as Preferences } from './preferences';
import { useReaderSettings } from './preferences';
import { useExperience } from '../audio/preferences';
import styles from './reader.module.css';
export function ReaderPreferencesDialog({
  mangaId,
  preferences,
  onClose,
}: {
  mangaId: number;
  preferences: Preferences;
  onClose(): void;
}) {
  const store = useReaderSettings();
  const experience = useExperience();
  const update = (patch: Partial<Preferences>) => store.update(mangaId, patch);
  return (
    <Dialog
      open
      title="Reader preferences"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose}>
          Done
        </button>
      }
    >
      <div className={styles.preferences}>
        <label>
          Upscaling
          <select
            aria-label="Upscaling"
            value={preferences.upscaleMode}
            onChange={(event) =>
              update({ upscaleMode: event.target.value as Preferences['upscaleMode'] })
            }
          >
            <option value="off">Off</option>
            <option value="fast">Fast</option>
            <option value="quality">Quality</option>
          </select>
        </label>
        <label>
          Sharpness
          <input
            aria-label="Upscale sharpness"
            type="range"
            min={0}
            max={100}
            value={preferences.sharpness * 100}
            onChange={(event) => update({ sharpness: Number(event.target.value) / 100 })}
          />
          <output>{Math.round(preferences.sharpness * 100)}%</output>
        </label>
        <p>
          Visible pages use GPU shaders when available. Originals stay readable during processing.
        </p>
        <label>
          <input type="checkbox" disabled />
          AI upscaling (beta)
        </label>
        <p>Not available in this version.</p>
        <label>
          <input
            type="checkbox"
            checked={Boolean(store.manga[mangaId])}
            onChange={(event) => store.override(mangaId, event.target.checked)}
          />
          Use preferences only for this manga
        </label>
        <p>
          {store.manga[mangaId]
            ? 'Editing a saved copy for this manga.'
            : 'Editing global reader defaults.'}
        </p>
        <label>
          Reading style
          <select
            aria-label="Reading style"
            value={preferences.style}
            onChange={(event) => update({ style: event.target.value as Preferences['style'] })}
          >
            <option value="strip">Long Strip</option>
            <option value="single">Single Page</option>
            <option value="double">Double Page</option>
            <option value="plus">Double Page · first alone</option>
          </select>
        </label>
        <p>
          First alone: page 1 stands alone, followed by 2–3, 4–5. Landscape pages stand alone in
          both double modes.
        </p>
        <label>
          Reading direction
          <select
            aria-label="Reading direction"
            value={preferences.direction}
            onChange={(event) =>
              update({ direction: event.target.value as Preferences['direction'] })
            }
          >
            <option value="ltr">Left to Right</option>
            <option value="rtl">Right to Left</option>
          </select>
        </label>
        <label>
          Image fit
          <select
            aria-label="Image fit"
            value={preferences.fit}
            onChange={(event) => update({ fit: event.target.value as Preferences['fit'] })}
          >
            <option value="width">Fit Width</option>
            <option value="height">Fit Height</option>
            <option value="screen">Fit Screen</option>
            <option value="original">Original size</option>
          </select>
        </label>
        <label>
          Top bar mode
          <select
            aria-label="Top bar mode"
            value={preferences.bar}
            onChange={(event) => update({ bar: event.target.value as Preferences['bar'] })}
          >
            <option value="sticky">Sticky · auto-hide</option>
            <option value="simple">Simple · always visible</option>
          </select>
        </label>
        <label>
          Image gap
          <input
            aria-label="Image gap"
            type="range"
            min={0}
            max={64}
            step={4}
            value={preferences.gap}
            onChange={(event) => update({ gap: Number(event.target.value) })}
          />
          <output>{preferences.gap}px</output>
        </label>
        <label>
          Preload pages
          <input
            aria-label="Preload pages"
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
          Dark background
        </label>
        <label>
          Background color
          <input
            aria-label="Reader background color"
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
          Page-turn sound
        </label>
        <p>Uses your pack’s pageTurn effect, or cursorMove at 15% volume.</p>
        <label>
          <input
            type="checkbox"
            checked={preferences.autoAdvance}
            onChange={(event) => update({ autoAdvance: event.target.checked })}
          />
          Auto-advance from chapter transition
        </label>
        <label>
          Reader music volume
          <input
            aria-label="Reader music volume"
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
          Mute music in reader
        </label>
      </div>
    </Dialog>
  );
}
