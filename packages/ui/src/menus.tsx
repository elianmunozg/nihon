import { t, useMessages } from './i18n';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Icon, Panel } from './components';
import type { IconName } from './components';
import { useFocusNavigation } from './focus-context';
import styles from './ui.module.css';
import { useDisplaySlot } from './display-queue';

export function CommandList<T extends string>({
  items,
  value,
  onChange,
  label = 'Commands',
}: {
  items: readonly { id: T; label: string; icon?: IconName; badge?: number }[];
  value: T;
  onChange: (id: T) => void;
  label?: string;
}) {
  useMessages();
  const [focused, setFocused] = useState<T | null>(null);
  const reduced = useReducedMotion();
  const id = useId();
  const selected = focused ?? value;
  return (
    <nav className={styles.commandList} aria-label={label} data-command-list>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          data-command={item.id}
          aria-current={value === item.id ? 'page' : undefined}
          tabIndex={value === item.id ? 0 : -1}
          className={`${styles.command} ${selected === item.id ? styles.commandSelected : ''}`}
          onFocus={() => setFocused(item.id)}
          onBlur={() => setFocused(null)}
          onClick={() => onChange(item.id)}
        >
          {selected === item.id && (
            <motion.span
              className={styles.commandHighlight}
              layoutId={`command-${id}`}
              transition={{ duration: reduced ? 0 : 0.18, ease: 'easeOut' }}
            />
          )}
          {item.icon ? <Icon name={item.icon} size={22} /> : null}
          <span>{t(item.label)}</span>
          {item.badge ? (
            <span
              className={styles.commandBadge}
              aria-label={t('{{value1}} new chapters', { value1: item.badge })}
            >
              {item.badge > 999 ? '999+' : item.badge}
            </span>
          ) : null}
          {selected === item.id ? (
            <motion.span
              layoutId={`pointer-${id}`}
              className={styles.commandPointer}
              aria-hidden="true"
              transition={{ duration: reduced ? 0 : 0.18 }}
            >
              ◆
            </motion.span>
          ) : null}
        </button>
      ))}
    </nav>
  );
}

export function InfoPanel({
  title,
  eyebrow,
  children,
  className,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  className?: string;
}) {
  useMessages();
  return (
    <Panel label={title} className={`${styles.infoPanel} ${className ?? ''}`}>
      {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
      <h2 className={styles.infoTitle}>{title}</h2>
      {children}
    </Panel>
  );
}

export function CurvedGauge({ value, label }: { value: number; label: string }) {
  useMessages();
  const bounded = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <div
      className={styles.curvedGauge}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={bounded}
    >
      <div className={styles.gaugeLabel}>
        <span>{label}</span>
        <strong>{Math.round(bounded)}%</strong>
      </div>
      <svg viewBox="0 0 300 76" fill="none" aria-hidden="true">
        <path d="M8 30C80 82 211 67 289 15" className={styles.gaugeTrack} />
        <path
          d="M8 30C80 82 211 67 289 15"
          className={styles.gaugeArc}
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - bounded}
        />
      </svg>
    </div>
  );
}

export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
  label = 'Sections',
}: {
  tabs: readonly { id: T; label: string; translate?: boolean }[];
  value: T;
  onChange: (id: T) => void;
  label?: string;
}) {
  useMessages();
  const { emit } = useFocusNavigation();
  return (
    <div className={styles.tabBar} role="tablist" aria-label={label} data-tab-group>
      {tabs.map((tab) => (
        <button
          type="button"
          role="tab"
          data-no-confirm-sound
          data-tab-sound="self"
          key={tab.id}
          aria-selected={value === tab.id}
          onClick={() => {
            if (value !== tab.id) emit('tabSwitch');
            onChange(tab.id);
          }}
        >
          {tab.translate === false ? tab.label : t(tab.label)}
        </button>
      ))}
    </div>
  );
}

export function Dialog({
  open,
  title,
  children,
  onClose,
  footer,
  priority = 0,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  priority?: number;
}) {
  useMessages();
  const id = useId();
  const activeOpen = useDisplaySlot('dialog', open, priority);
  const container = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const { emit, registerBackHandler } = useFocusNavigation();
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    if (!activeOpen && open && container.current) container.current.style.visibility = 'hidden';
    else if (activeOpen && container.current) container.current.style.visibility = '';
  }, [activeOpen, open]);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!activeOpen) return;
    const dialogElement = container.current;
    dialogElement?.removeAttribute('inert');
    const previous = document.activeElement;
    emit('menuOpen');
    const removeBack = registerBackHandler(() => {
      close.current();
      return true;
    }, 100);
    container.current?.querySelector<HTMLElement>('button,input,select,[tabindex]')?.focus();
    return () => {
      removeBack();
      // AnimatePresence retains closing panels; they must leave navigation scope now.
      dialogElement?.setAttribute('inert', '');
      emit('menuClose');
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [activeOpen, emit, registerBackHandler]);
  return createPortal(
    <AnimatePresence>
      {activeOpen ? (
        <motion.div
          className={styles.dialogBackdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              emit('cancel');
              onClose();
            }
          }}
        >
          <motion.div
            ref={container}
            data-nav-dialog
            role="dialog"
            aria-modal="true"
            aria-labelledby={id}
            className={styles.dialog}
            initial={{ opacity: 0, scaleY: reduced ? 1 : 0.88, y: reduced ? 0 : 16 }}
            animate={{ opacity: 1, scaleY: 1, y: 0 }}
            exit={{ opacity: 0, scaleY: reduced ? 1 : 0.9, y: reduced ? 0 : 12 }}
            transition={{ duration: reduced ? 0 : 0.18 }}
          >
            <div className={styles.dialogHeader}>
              <h2 id={id}>{title}</h2>
              <button
                type="button"
                aria-label={t('Close dialog')}
                data-no-confirm-sound
                onClick={() => {
                  emit('cancel');
                  onClose();
                }}
              >
                ×
              </button>
            </div>
            <div className={styles.dialogContent}>{children}</div>
            {footer ? <div className={styles.dialogFooter}>{footer}</div> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

export function Toast({
  message,
  onDismiss,
  tone = 'success',
  action,
}: {
  message: string;
  onDismiss?: () => void;
  tone?: 'success' | 'error';
  action?: ReactNode;
}) {
  useMessages();
  const activeOpen = useDisplaySlot('toast', true);
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  }, [onDismiss]);
  useEffect(() => {
    if (!activeOpen) return;
    const timer = setTimeout(() => dismiss.current?.(), 7000);
    return () => clearTimeout(timer);
  }, [activeOpen, message]);
  const reduced = useReducedMotion();
  if (!activeOpen) return null;
  return createPortal(
    <motion.div
      data-toast
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 900,
        maxWidth: 'min(600px, calc(100vw - 32px))',
      }}
      className={`${styles.toast} ${tone === 'error' ? styles.toastError : ''}`}
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: reduced ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduced ? 0 : 12 }}
      transition={{ duration: reduced ? 0 : 0.18 }}
    >
      <Icon name={tone === 'error' ? 'moon' : 'check'} size={20} />
      <span>{t(message)}</span>
      {action ? <div className={styles.toastAction}>{action}</div> : null}
      {onDismiss ? (
        <button type="button" onClick={onDismiss} aria-label={t('Dismiss notification')}>
          ×
        </button>
      ) : null}
    </motion.div>,
    document.body,
  );
}

const defaultTips = [
  'Use the D-pad or arrow keys to move between commands.',
  'Press A or Enter to confirm. Press B or Esc to go back.',
  'Shoulder buttons switch between the active set of tabs.',
  'Personal audio and wallpapers stay in your private packs folder.',
];
export function LoadingScreen({
  title = 'A new chapter is unfolding',
  message = 'Preparing your reading space…',
  tips = defaultTips,
}: {
  title?: string;
  message?: string;
  tips?: readonly string[];
}) {
  useMessages();
  const [tip, setTip] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(
      () => setTip((value) => (value + 1) % Math.max(tips.length, 1)),
      10_000,
    );
    return () => window.clearInterval(timer);
  }, [tips.length]);
  return (
    <div className={styles.loadingScreen} role="status">
      <div className={styles.loadingEmblem} aria-hidden="true">
        <Icon name="star" size={36} />
      </div>
      <h2>{t(title)}</h2>
      <p>{t(message)}</p>
      <div className={styles.loadingTrack}>
        <span />
      </div>
      <p className={styles.loadingTip}>{t(tips[tip] ?? tips[0] ?? '')}</p>
    </div>
  );
}
