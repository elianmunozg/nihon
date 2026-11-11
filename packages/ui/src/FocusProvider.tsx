import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { FocusNavigationContext } from './focus-context';
import { gamepadActions, GamepadRepeater, nearestFocusIndex, wrapIndex } from './focus-model';
import type { Direction, InputDevice, NavigationAction, UiSoundEvent } from './focus-model';
import { getControls, KEY_BINDINGS, matchedBinding } from './controls';

const controlSelector =
  'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex]:not([tabindex="-1"])';
function visible(element: HTMLElement): boolean {
  return (
    !element.closest('[hidden],[inert],[aria-hidden="true"]') &&
    element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility !== 'hidden'
  );
}
function scope(): ParentNode {
  return (
    [...document.querySelectorAll<HTMLElement>('[data-nav-dialog]')].filter(visible).at(-1) ??
    document
  );
}
function controls(): HTMLElement[] {
  return [...scope().querySelectorAll<HTMLElement>(controlSelector)].filter(visible);
}
function changeNativeValue(element: HTMLInputElement | HTMLSelectElement, value: string): void {
  const prototype =
    element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}
function changeControl(element: Element | null, direction: Direction): boolean {
  if (element instanceof HTMLSelectElement && ['up', 'down', 'left', 'right'].includes(direction)) {
    const step = direction === 'down' || direction === 'right' ? 1 : -1;
    const options = [...element.options].filter((option) => !option.disabled);
    const current = options.findIndex((option) => option.value === element.value);
    const next = options[wrapIndex(current, step, options.length)];
    if (next) changeNativeValue(element, next.value);
    return true;
  }
  if (
    element instanceof HTMLInputElement &&
    element.type === 'range' &&
    ['left', 'right'].includes(direction)
  ) {
    const step = Number(element.step) || 1;
    const min = element.min ? Number(element.min) : 0;
    const max = element.max ? Number(element.max) : 100;
    changeNativeValue(
      element,
      String(
        Math.min(
          max,
          Math.max(min, Number(element.value) + (direction === 'right' ? step : -step)),
        ),
      ),
    );
    return true;
  }
  return false;
}

export function FocusProvider({
  children,
  onEvent,
  onBack,
  onDeviceChange,
}: {
  children: ReactNode;
  onEvent?: ((event: UiSoundEvent) => void) | undefined;
  onBack?: (() => void) | undefined;
  onDeviceChange?: ((device: InputDevice) => void) | undefined;
}) {
  const [device, setDevice] = useState<InputDevice>('keyboard');
  const backHandlers = useRef<Array<{ handler: () => boolean | void; priority: number }>>([]);
  const eventCallback = useRef(onEvent);
  const backCallback = useRef(onBack);
  const deviceCallback = useRef(onDeviceChange);
  useEffect(() => {
    eventCallback.current = onEvent;
    backCallback.current = onBack;
    deviceCallback.current = onDeviceChange;
  }, [onEvent, onBack, onDeviceChange]);
  const emit = useCallback((event: UiSoundEvent) => eventCallback.current?.(event), []);
  const registerBackHandler = useCallback((handler: () => boolean | void, priority = 0) => {
    const entry = { handler, priority };
    backHandlers.current.push(entry);
    return () => {
      backHandlers.current = backHandlers.current.filter((item) => item !== entry);
    };
  }, []);
  const back = useCallback(() => {
    emit('cancel');
    const handlers = [...backHandlers.current]
      .reverse()
      .sort((left, right) => right.priority - left.priority);
    for (const entry of handlers) if (entry.handler() !== false) return;
    backCallback.current?.();
  }, [emit]);

  useEffect(() => {
    let previousFocus: Element | null = null;
    let animationFrame = 0;
    let pointerX: number | undefined;
    let pointerY: number | undefined;
    const repeater = new GamepadRepeater();
    const selectDevice = (next: InputDevice) => {
      setDevice((current) => (current === next ? current : next));
      deviceCallback.current?.(next);
      document.documentElement.dataset.inputDevice = next;
    };
    const move = (direction: Direction, fromGamepad = false) => {
      const active = document.activeElement;
      if (fromGamepad && changeControl(active, direction)) {
        emit('cursorMove');
        return;
      }
      const group = active?.closest<HTMLElement>('[data-command-list]');
      if (group && (direction === 'up' || direction === 'down')) {
        const items = [
          ...group.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
        ].filter(visible);
        const next =
          items[
            wrapIndex(
              items.findIndex((item) => item === active),
              direction === 'down' ? 1 : -1,
              items.length,
            )
          ];
        next?.focus();
        return;
      }
      const candidates = controls();
      const current = candidates.findIndex((item) => item === active);
      const next =
        current === -1
          ? 0
          : nearestFocusIndex(
              candidates.map((item) => item.getBoundingClientRect()),
              current,
              direction,
            );
      candidates[next]?.focus();
    };
    const tabs = (step: -1 | 1) => {
      const group =
        document.activeElement?.closest<HTMLElement>('[data-tab-group]') ??
        [...scope().querySelectorAll<HTMLElement>('[data-tab-group]')].filter(visible).at(-1);
      if (!group) return;
      const options = [...group.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)')];
      const current = options.findIndex((item) => item.getAttribute('aria-selected') === 'true');
      const next = options[wrapIndex(current, step, options.length)];
      if (next) {
        // TabBar emits its own semantic sound; a bumper action is one interaction.
        previousFocus = next;
        next.focus();
        if (next.dataset.tabSound !== 'self') emit('tabSwitch');
        next.click();
      }
    };
    const perform = (action: NavigationAction) => {
      window.dispatchEvent(new CustomEvent('nihon:gamepad-interaction'));
      selectDevice('gamepad');
      if (
        scope() === document &&
        !window.dispatchEvent(
          new CustomEvent('nihon:reader-action', { detail: action, cancelable: true }),
        )
      )
        return;
      if (action === 'back') back();
      else if (action === 'secondary' || action === 'filters') {
        if (scope() === document)
          window.dispatchEvent(
            new CustomEvent('nihon:catalog-action', { detail: action, cancelable: true }),
          );
      } else if (action === 'confirm') {
        const active = document.activeElement;
        if (active instanceof HTMLInputElement && active.type === 'checkbox') active.click();
        else if (active instanceof HTMLSelectElement) {
          emit('confirm');
          const options = controls();
          const current = options.findIndex((item) => item === active);
          options[wrapIndex(current, 1, options.length)]?.focus();
        } else if (active instanceof HTMLElement && active !== document.body) active.click();
        else controls()[0]?.focus();
      } else if (action === 'previousTab' || action === 'nextTab')
        tabs(action === 'nextTab' ? 1 : -1);
      else if (action === 'zoomIn' || action === 'zoomOut') return;
      else move(action, true);
    };
    const poll = (now: number) => {
      animationFrame = 0;
      if (document.hasFocus() && !document.hidden) {
        const pad = navigator.getGamepads?.().find((item) => item?.connected);
        const config = getControls();
        const actions = pad ? gamepadActions(pad, config) : [];
        for (const action of repeater.update(actions, now, config.sensitivity)) perform(action);
      } else {
        repeater.update([], now);
        return;
      }
      animationFrame = requestAnimationFrame(poll);
    };
    const schedule = () => {
      if (document.hasFocus() && !document.hidden && !animationFrame)
        animationFrame = requestAnimationFrame(poll);
      else if ((!document.hasFocus() || document.hidden) && animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        repeater.update([], performance.now());
      }
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('[data-binding-capture]')) return;
      selectDevice('keyboard');
      const editing =
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement ||
        (event.target instanceof HTMLElement && event.target.isContentEditable);
      const config = getControls(),
        readerScope = scope() === document && !!document.querySelector('[data-reader-root]');
      const binding = matchedBinding(config, event, readerScope ? 'reader' : 'menu');
      if (binding === 'fullscreen') {
        event.preventDefault();
        window.dispatchEvent(new Event('nihon:fullscreen'));
        return;
      }
      const readerKey = binding?.startsWith('reader')
        ? KEY_BINDINGS.find((entry) => entry[0] === binding)?.[3]
        : undefined;
      const canonical = readerKey === 'Space' ? ' ' : readerKey;
      if (
        scope() === document &&
        !editing &&
        !window.dispatchEvent(
          new CustomEvent('nihon:reader-key', {
            detail: canonical
              ? {
                  key: canonical,
                  target: event.target,
                  shiftKey: event.shiftKey,
                  altKey: false,
                  ctrlKey: false,
                  metaKey: false,
                }
              : binding === 'back'
                ? event
                : {
                    key: '',
                    target: event.target,
                    shiftKey: false,
                    altKey: false,
                    ctrlKey: false,
                    metaKey: false,
                  },
            cancelable: true,
          }),
        )
      ) {
        event.preventDefault();
        return;
      }
      if (
        (binding === 'secondary' || binding === 'filters') &&
        scope() === document &&
        !(
          event.target instanceof HTMLInputElement ||
          event.target instanceof HTMLTextAreaElement ||
          event.target instanceof HTMLSelectElement ||
          (event.target instanceof HTMLElement && event.target.isContentEditable)
        )
      ) {
        const action = new CustomEvent('nihon:catalog-action', {
          detail: binding,
          cancelable: true,
        });
        window.dispatchEvent(action);
        if (action.defaultPrevented) event.preventDefault();
        return;
      }
      if (binding === 'back') {
        event.preventDefault();
        event.stopPropagation();
        back();
        return;
      }
      if (binding === 'previousTab' || binding === 'nextTab') {
        event.preventDefault();
        tabs(binding === 'nextTab' ? 1 : -1);
        return;
      }
      if (event.key === 'Tab' && scope() !== document) {
        const options = controls();
        const index = options.findIndex((item) => item === document.activeElement);
        if ((event.shiftKey && index <= 0) || (!event.shiftKey && index === options.length - 1)) {
          event.preventDefault();
          options[event.shiftKey ? options.length - 1 : 0]?.focus();
        }
        return;
      }
      if (binding === 'confirm' && !editing && event.key !== 'Enter') {
        event.preventDefault();
        perform('confirm');
        return;
      }
      const direction = ['up', 'down', 'left', 'right'].includes(binding ?? '')
        ? (binding as Direction)
        : undefined;
      if (!direction) return;
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement ||
        event.target instanceof HTMLTextAreaElement ||
        (event.target instanceof HTMLElement && event.target.isContentEditable)
      )
        return;
      event.preventDefault();
      move(direction);
    };
    const focus = (event: FocusEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target !== previousFocus &&
        event.target.matches(controlSelector)
      ) {
        previousFocus = event.target;
        emit('cursorMove');
      }
    };
    const pointer = (event: PointerEvent) => {
      // Layout changes can fire pointerover beneath a stationary mouse. Only real
      // coordinate changes may replace keyboard/controller focus.
      if (event.clientX === pointerX && event.clientY === pointerY) return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      selectDevice('pointer');
      const target =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('button,a[href],summary,[role="tab"]')
          : null;
      if (target && target !== document.activeElement && visible(target))
        target.focus({ preventScroll: true });
    };
    const click = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest(controlSelector) &&
        !event.target.closest('[data-no-confirm-sound]')
      )
        emit('confirm');
    };
    document.addEventListener('keydown', keydown, true);
    document.addEventListener('focusin', focus);
    document.addEventListener('pointermove', pointer);
    document.addEventListener('click', click, true);
    schedule();
    window.addEventListener('focus', schedule);
    window.addEventListener('blur', schedule);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      document.removeEventListener('keydown', keydown, true);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('pointermove', pointer);
      document.removeEventListener('click', click, true);
      cancelAnimationFrame(animationFrame);
      window.removeEventListener('focus', schedule);
      window.removeEventListener('blur', schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [emit, back]);

  const value = useMemo(
    () => ({ device, emit, back, registerBackHandler }),
    [device, emit, back, registerBackHandler],
  );
  return <FocusNavigationContext value={value}>{children}</FocusNavigationContext>;
}
