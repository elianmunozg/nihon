import { t, useMessages } from '@nihon/ui';
import { useState } from 'react';
import { Dialog, Icon } from '@nihon/ui';
import { screenApi, messageOf } from '../extensions/api';
import { useExperience } from '../audio/preferences';
import { useAudioExperience } from '../audio/experience-context';
import { useCatalogPreferences } from '../catalog/preferences';
import { saveAppSettings } from './preferences';
import styles from './settings.module.css';

const STEPS = [
  'Welcome to Nihon',
  'Choose your sound',
  'Your extension repositories',
  'Content preference',
  'Your next chapter awaits',
] as const;
export function Onboarding() {
  useMessages();
  const [step, setStep] = useState(0),
    [url, setUrl] = useState(''),
    [sound, setSound] = useState('default'),
    [error, setError] = useState<string | null>(null),
    [busy, setBusy] = useState(false);
  const experience = useExperience(),
    catalog = useCatalogPreferences(),
    audio = useAudioExperience();
  async function finish() {
    setBusy(true);
    try {
      await saveAppSettings({ onboardingComplete: true });
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }
  async function next() {
    setBusy(true);
    setError(null);
    try {
      if (step === 1) {
        experience.selectPack(sound === 'none' ? 'default' : sound);
        experience.setAudio({ masterMuted: sound === 'none' });
      }
      if (step === 2 && url.trim()) {
        const health = await window.nihon.repositories.inspect(url.trim());
        if (!health.valid)
          throw new Error(health.message ?? 'The repository could not be validated.');
        const api = await screenApi(),
          repos = await api.listExtensionRepositories();
        await api.setExtensionRepositories([
          ...repos.nodes.map((repo) => repo.indexUrl),
          url.trim(),
        ]);
      }
      setStep((value) => Math.min(4, value + 1));
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      title={t(STEPS[step]!)}
      onClose={() => {
        if (!busy) void finish();
      }}
      footer={
        <div className={styles.actions}>
          <button type="button" disabled={busy} onClick={() => void finish()}>
            {t('Skip setup')}
          </button>
          {step > 0 && step < 4 ? (
            <button type="button" disabled={busy} onClick={() => setStep((value) => value - 1)}>
              {t('Previous')}
            </button>
          ) : null}
          {step === 2 ? (
            <button type="button" disabled={busy} onClick={() => setStep(3)}>
              {t('Skip repository')}
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => void (step === 4 ? finish() : next())}
          >
            {step === 4 ? t('Enter Nihon') : busy ? t('Working…') : t('Next')}
          </button>
        </div>
      }
    >
      <div className={styles.section}>
        <Icon name="star" size={38} />
        <p>
          {t('Step')} {step + 1} {t('of 5')}
        </p>
        {step === 0 ? (
          <>
            <h3>{t('A quiet home for your stories.')}</h3>
            <p>
              {t(
                'Choose how Nihon looks and sounds, then connect the sources you trust. Your manga service stays private on this device. Every step is optional.',
              )}
            </p>
          </>
        ) : step === 1 ? (
          <>
            <label>
              {t('Sound pack')}
              <select
                aria-label={t('Setup sound pack')}
                value={sound}
                onChange={(event) => setSound(event.target.value)}
              >
                <option value="none">{t('None — silence')}</option>
                <option value="default">{t('Original synth sounds')}</option>
                {audio.packs
                  .filter((pack) => pack.id !== 'default')
                  .map((pack) => (
                    <option key={pack.id} value={pack.id}>
                      {pack.name}
                    </option>
                  ))}
              </select>
            </label>
            <p>
              {t(
                'Personal music and sound files belong in your private packs folder. You can map them later in Settings → Audio.',
              )}
            </p>
          </>
        ) : step === 2 ? (
          <>
            <label>
              {t('Repository index URL')}
              <input
                aria-label={t('Setup repository URL')}
                type="url"
                placeholder="https://…/index.min.json"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              />
            </label>
            <p>
              {t(
                'Nihon ships with no repositories. Extensions are third-party code; add only repositories you trust. You can skip this and add one in Extensions later.',
              )}
            </p>
          </>
        ) : step === 3 ? (
          <>
            <label>
              <input
                type="checkbox"
                checked={catalog.hideNsfw}
                onChange={(event) => catalog.setHideNsfw(event.target.checked)}
              />
              {t('Hide NSFW sources and content')}
            </label>
            <p>{t('This is enabled by default. Mixed and adult sources stay hidden in Browse.')}</p>
          </>
        ) : (
          <>
            <h3>{t('Make time for a little wonder.')}</h3>
            <p>
              {t(
                'Open Settings whenever you want to change these choices. Setup can be run again under About.',
              )}
            </p>
          </>
        )}
        {error ? (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
