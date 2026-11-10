import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { FocusProvider } from './FocusProvider';
import { Dialog, TabBar } from './menus';

beforeEach(() => {
  vi.stubGlobal('PointerEvent', MouseEvent);
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn(() => 1),
  );
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function () {
    const rect = new DOMRect(0, 0, 100, 30);
    return {
      0: rect,
      length: 1,
      item: () => rect,
      [Symbol.iterator]: function* () {
        yield rect;
      },
    } as DOMRectList;
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('one document focus controller', () => {
  it('wraps command focus and emits confirm before the target transition', () => {
    const order: string[] = [];
    render(
      <FocusProvider onEvent={(event) => order.push(event)}>
        <nav data-command-list>
          <button type="button">First</button>
          <button type="button" onClick={() => order.push('transition')}>
            Second
          </button>
        </nav>
      </FocusProvider>,
    );
    act(() => screen.getByRole('button', { name: 'First' }).focus());
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Second' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'First' }));
    fireEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(order.slice(-2)).toEqual(['confirm', 'transition']);
  });
  it('does not replay cursor movement while hovering the same focused control', () => {
    const onEvent = vi.fn();
    render(
      <FocusProvider onEvent={onEvent}>
        <button type="button">Explore</button>
      </FocusProvider>,
    );
    const button = screen.getByRole('button', { name: 'Explore' });
    fireEvent.pointerMove(button, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(button, { clientX: 11, clientY: 10 });
    fireEvent.pointerMove(button, { clientX: 12, clientY: 10 });
    expect(onEvent.mock.calls.filter(([event]) => event === 'cursorMove')).toHaveLength(1);
  });
  it('preserves keyboard focus when layout changes beneath a stationary pointer', () => {
    render(
      <FocusProvider>
        <button type="button">Explore</button>
        <button type="button">Library</button>
      </FocusProvider>,
    );
    const explore = screen.getByRole('button', { name: 'Explore' });
    const library = screen.getByRole('button', { name: 'Library' });
    fireEvent.pointerMove(explore, { clientX: 10, clientY: 10 });
    act(() => library.focus());
    fireEvent.pointerOver(explore, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(explore, { clientX: 10, clientY: 10 });
    expect(document.activeElement).toBe(library);
    fireEvent.pointerMove(explore, { clientX: 11, clientY: 10 });
    expect(document.activeElement).toBe(explore);
  });
  it('keeps Tab inside the active dialog scope', () => {
    render(
      <FocusProvider>
        <button type="button">Outside</button>
        <div data-nav-dialog>
          <button type="button">Start</button>
          <button type="button">End</button>
        </div>
      </FocusProvider>,
    );
    act(() => screen.getByRole('button', { name: 'End' }).focus());
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Start' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'End' }));
  });
  it('releases tab navigation while a closing dialog is still animating', () => {
    function ClosingDialog() {
      const [open, setOpen] = useState(true);
      const [tab, setTab] = useState('available');
      return (
        <FocusProvider>
          <TabBar
            tabs={[
              { id: 'available', label: 'Available' },
              { id: 'updates', label: 'Updates' },
            ]}
            value={tab}
            onChange={setTab}
          />
          <Dialog open={open} title="Languages" onClose={() => setOpen(false)}>
            <button type="button" onClick={() => setOpen(false)}>
              Done
            </button>
          </Dialog>
        </FocusProvider>
      );
    }
    render(<ClosingDialog />);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    // Animation frames are paused, so the exit panel remains in the DOM.
    expect(document.querySelector('[data-nav-dialog]')?.hasAttribute('inert')).toBe(true);
    fireEvent.keyDown(document, { key: 'PageDown' });
    expect(screen.getByRole('tab', { name: 'Updates' }).getAttribute('aria-selected')).toBe('true');
  });
  it('preserves native range arrow handling', () => {
    render(
      <FocusProvider>
        <input type="range" aria-label="Volume" defaultValue="50" />
      </FocusProvider>,
    );
    const slider = screen.getByRole('slider', { name: 'Volume' });
    const event = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    act(() => slider.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(false);
  });
  it('lets controller A leave a select even when no control is geometrically to its right', () => {
    let frame: FrameRequestCallback | undefined;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frame = callback;
      return 1;
    });
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    const previous = Object.getOwnPropertyDescriptor(navigator, 'getGamepads');
    Object.defineProperty(navigator, 'getGamepads', {
      configurable: true,
      value: () => [{ connected: true, axes: [], buttons: [{ pressed: true }] }],
    });
    try {
      render(
        <FocusProvider>
          <select aria-label="Event">
            <option>Confirm</option>
            <option>Cancel</option>
          </select>
          <button type="button">Save mapping</button>
        </FocusProvider>,
      );
      act(() => screen.getByRole('combobox', { name: 'Event' }).focus());
      act(() => frame?.(0));
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Save mapping' }));
    } finally {
      if (previous) Object.defineProperty(navigator, 'getGamepads', previous);
      else Reflect.deleteProperty(navigator, 'getGamepads');
    }
  });
});
