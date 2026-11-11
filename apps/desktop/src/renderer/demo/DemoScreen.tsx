import { t, useMessages } from '@nihon/ui';
import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  CommandList,
  CurvedGauge,
  Dialog,
  HelpBar,
  InfoPanel,
  LoadingScreen,
  Panel,
  TabBar,
  Toast,
} from '@nihon/ui';
import styles from './demo.module.css';

export function DemoScreen() {
  useMessages();
  const [command, setCommand] = useState('explore');
  const [tab, setTab] = useState('panels');
  const [dialog, setDialog] = useState(false);
  const [toast, setToast] = useState(false);
  const [progress, setProgress] = useState(64);
  return (
    <div className={styles.gallery}>
      <p className={styles.note}>
        {t(
          'An interactive gallery of original Nihon components. Values below are demonstration examples.',
        )}
      </p>
      <TabBar
        tabs={[
          { id: 'panels', label: 'Panels & commands' },
          { id: 'feedback', label: 'Feedback & loading' },
        ]}
        value={tab}
        onChange={setTab}
        label={t('Gallery sections')}
      />
      {tab === 'panels' ? (
        <div className={styles.grid}>
          <Panel label={t('Command list demonstration')} className={styles.example}>
            <h2>{t('CommandList')}</h2>
            <CommandList
              items={[
                { id: 'explore', label: 'Explore', icon: 'compass' },
                { id: 'collection', label: 'Collection', icon: 'library' },
                { id: 'rest', label: 'Rest', icon: 'moon' },
              ]}
              value={command}
              onChange={setCommand}
              label={t('Demo commands')}
            />
            <p>
              {t('Selected command:')} {command}
              {t('. Arrows or the D-pad move the glowing pointer.')}
            </p>
          </Panel>
          <InfoPanel title={t('A signal in the stars')} eyebrow={t('InfoPanel')}>
            <p>
              {t(
                'Translucent gradients and original geometric borders keep the scene readable. Motion follows your operating system preference.',
              )}
            </p>
            <CurvedGauge value={progress} label={t('Example reading progress')} />
            <label className={styles.range}>
              {t('Preview progress')}
              <input
                type="range"
                min="0"
                max="100"
                value={progress}
                onChange={(event) => setProgress(Number(event.target.value))}
              />
            </label>
          </InfoPanel>
          <Panel label={t('Help bar demonstration')} className={styles.exampleWide}>
            <h2>{t('HelpBar')}</h2>
            <HelpBar />
            <p>
              {t(
                'Button prompts follow the most recent keyboard, pointer, or gamepad interaction.',
              )}
            </p>
          </Panel>
        </div>
      ) : (
        <div className={styles.grid}>
          <Panel label={t('Dialog and toast demonstration')} className={styles.example}>
            <h2>{t('Dialog & Toast')}</h2>
            <p>
              {t(
                'Dialogs trap focus, support Esc/B, then return focus to the command that opened them.',
              )}
            </p>
            <div className={styles.actions}>
              <button type="button" onClick={() => setDialog(true)}>
                {t('Open dialog')}
              </button>
              <button type="button" onClick={() => setToast(true)}>
                {t('Show toast')}
              </button>
            </div>
            <AnimatePresence>
              {toast ? (
                <Toast
                  message={t('This is an example notification.')}
                  onDismiss={() => setToast(false)}
                />
              ) : null}
            </AnimatePresence>
          </Panel>
          <Panel label={t('Loading demonstration')}>
            <LoadingScreen
              title={t('The horizon is opening')}
              message={t('Loading component demonstration')}
            />
          </Panel>
        </div>
      )}
      <Dialog
        open={dialog}
        title={t('A moment between chapters')}
        onClose={() => setDialog(false)}
        footer={
          <button type="button" onClick={() => setDialog(false)}>
            {t('Continue the journey')}
          </button>
        }
      >
        <p>
          {t(
            "This is an original command-menu dialog. Tab stays inside the panel; Esc or the controller's B button returns to the gallery.",
          )}
        </p>
      </Dialog>
    </div>
  );
}
