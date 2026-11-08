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
  const [command, setCommand] = useState('explore');
  const [tab, setTab] = useState('panels');
  const [dialog, setDialog] = useState(false);
  const [toast, setToast] = useState(false);
  const [progress, setProgress] = useState(64);
  return (
    <div className={styles.gallery}>
      <p className={styles.note}>
        An interactive gallery of original Nihon components. Values below are demonstration
        examples.
      </p>
      <TabBar
        tabs={[
          { id: 'panels', label: 'Panels & commands' },
          { id: 'feedback', label: 'Feedback & loading' },
        ]}
        value={tab}
        onChange={setTab}
        label="Gallery sections"
      />
      {tab === 'panels' ? (
        <div className={styles.grid}>
          <Panel label="Command list demonstration" className={styles.example}>
            <h2>CommandList</h2>
            <CommandList
              items={[
                { id: 'explore', label: 'Explore', icon: 'compass' },
                { id: 'collection', label: 'Collection', icon: 'library' },
                { id: 'rest', label: 'Rest', icon: 'moon' },
              ]}
              value={command}
              onChange={setCommand}
              label="Demo commands"
            />
            <p>Selected command: {command}. Arrows or the D-pad move the glowing pointer.</p>
          </Panel>
          <InfoPanel title="A signal in the stars" eyebrow="InfoPanel">
            <p>
              Translucent gradients and original geometric borders keep the scene readable. Motion
              follows your operating system preference.
            </p>
            <CurvedGauge value={progress} label="Example reading progress" />
            <label className={styles.range}>
              Preview progress
              <input
                type="range"
                min="0"
                max="100"
                value={progress}
                onChange={(event) => setProgress(Number(event.target.value))}
              />
            </label>
          </InfoPanel>
          <Panel label="Help bar demonstration" className={styles.exampleWide}>
            <h2>HelpBar</h2>
            <HelpBar />
            <p>Button prompts follow the most recent keyboard, pointer, or gamepad interaction.</p>
          </Panel>
        </div>
      ) : (
        <div className={styles.grid}>
          <Panel label="Dialog and toast demonstration" className={styles.example}>
            <h2>Dialog & Toast</h2>
            <p>
              Dialogs trap focus, support Esc/B, then return focus to the command that opened them.
            </p>
            <div className={styles.actions}>
              <button type="button" onClick={() => setDialog(true)}>
                Open dialog
              </button>
              <button type="button" onClick={() => setToast(true)}>
                Show toast
              </button>
            </div>
            <AnimatePresence>
              {toast ? (
                <Toast
                  message="This is an example notification."
                  onDismiss={() => setToast(false)}
                />
              ) : null}
            </AnimatePresence>
          </Panel>
          <Panel label="Loading demonstration">
            <LoadingScreen
              title="The horizon is opening"
              message="Loading component demonstration"
            />
          </Panel>
        </div>
      )}
      <Dialog
        open={dialog}
        title="A moment between chapters"
        onClose={() => setDialog(false)}
        footer={
          <button type="button" onClick={() => setDialog(false)}>
            Continue the journey
          </button>
        }
      >
        <p>
          This is an original command-menu dialog. Tab stays inside the panel; Esc or the
          controller's B button returns to the gallery.
        </p>
      </Dialog>
    </div>
  );
}
