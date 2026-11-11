import type { ReactNode } from 'react';
import { Icon, Panel } from './components';
import { useMessages } from './i18n';
import styles from './ui.module.css';
export function ScreenState({ title, children }: { title: string; children?: ReactNode }) {
  useMessages();
  return (
    <Panel className={styles.infoPanel} label={title}>
      <Icon name="book" size={42} />
      <h2>{title}</h2>
      <div>{children}</div>
    </Panel>
  );
}
