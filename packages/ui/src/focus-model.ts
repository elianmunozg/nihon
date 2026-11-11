export type InputDevice = 'keyboard' | 'gamepad' | 'pointer';
export type UiSoundEvent =
  'cursorMove' | 'confirm' | 'cancel' | 'menuOpen' | 'menuClose' | 'tabSwitch';
export type Direction = 'up' | 'down' | 'left' | 'right';
export type NavigationAction =
  | Direction
  | 'confirm'
  | 'back'
  | 'previousTab'
  | 'nextTab'
  | 'secondary'
  | 'filters'
  | 'zoomIn'
  | 'zoomOut';
export interface FocusRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function wrapIndex(index: number, direction: -1 | 1, length: number): number {
  return length > 0 ? (((index + direction) % length) + length) % length : -1;
}

/** Prefer the closest control in the requested half-plane, penalizing sideways drift. */
export function nearestFocusIndex(
  rects: readonly FocusRect[],
  current: number,
  direction: Direction,
): number {
  const origin = rects[current];
  if (!origin) return rects.length ? 0 : -1;
  const x = origin.left + origin.width / 2;
  const y = origin.top + origin.height / 2;
  let candidate = -1;
  let best = Infinity;
  rects.forEach((rect, index) => {
    if (index === current) return;
    const dx = rect.left + rect.width / 2 - x;
    const dy = rect.top + rect.height / 2 - y;
    const forward =
      direction === 'right' ? dx : direction === 'left' ? -dx : direction === 'down' ? dy : -dy;
    const cross = direction === 'right' || direction === 'left' ? Math.abs(dy) : Math.abs(dx);
    if (forward <= 1) return;
    const score = forward + cross * 2.4 + (cross * cross) / Math.max(forward, 1);
    if (score < best) {
      best = score;
      candidate = index;
    }
  });
  return candidate;
}

export interface GamepadSnapshot {
  buttons: readonly { pressed: boolean; value?: number }[];
  axes: readonly number[];
}

export function gamepadActions(
  pad: GamepadSnapshot,
  config?: { gamepad: Record<NavigationAction, number>; deadzone: number },
): NavigationAction[] {
  const pressed = (index: number) => pad.buttons[index]?.pressed ?? false;
  const x = pad.axes[0] ?? 0;
  const y = pad.axes[1] ?? 0;
  const actions: NavigationAction[] = [];
  if (config) {
    for (const [action, index] of Object.entries(config.gamepad) as Array<
      [NavigationAction, number]
    >)
      if (
        pressed(index) ||
        ((action === 'zoomIn' || action === 'zoomOut') && (pad.buttons[index]?.value ?? 0) > 0.5)
      )
        actions.push(action);
    if (x < -config.deadzone && !actions.includes('left')) actions.push('left');
    if (x > config.deadzone && !actions.includes('right')) actions.push('right');
    if (y < -config.deadzone && !actions.includes('up')) actions.push('up');
    if (y > config.deadzone && !actions.includes('down')) actions.push('down');
    return actions;
  }
  if (pressed(12) || y < -0.65) actions.push('up');
  if (pressed(13) || y > 0.65) actions.push('down');
  if (pressed(14) || x < -0.65) actions.push('left');
  if (pressed(15) || x > 0.65) actions.push('right');
  if (pressed(0)) actions.push('confirm');
  if (pressed(1)) actions.push('back');
  if (pressed(2)) actions.push('secondary');
  if (pressed(3)) actions.push('filters');
  if (pressed(4)) actions.push('previousTab');
  if (pressed(5)) actions.push('nextTab');
  if (pressed(6) || (pad.buttons[6]?.value ?? 0) > 0.5) actions.push('zoomOut');
  if (pressed(7) || (pad.buttons[7]?.value ?? 0) > 0.5) actions.push('zoomIn');
  return actions;
}

/** Edge-trigger buttons; directional holds repeat slowly after a deliberate first pause. */
export class GamepadRepeater {
  #held = new Map<NavigationAction, { since: number; last: number }>();
  update(actions: readonly NavigationAction[], now: number, sensitivity = 1): NavigationAction[] {
    const active = new Set(actions);
    for (const action of this.#held.keys()) if (!active.has(action)) this.#held.delete(action);
    const emitted: NavigationAction[] = [];
    for (const action of active) {
      const held = this.#held.get(action);
      if (!held) {
        this.#held.set(action, { since: now, last: now });
        emitted.push(action);
        continue;
      }
      if (
        ['up', 'down', 'left', 'right', 'zoomIn', 'zoomOut'].includes(action) &&
        now - held.since >= 340 &&
        now - held.last >= 145 / sensitivity
      ) {
        held.last = now;
        emitted.push(action);
      }
    }
    return emitted;
  }
}
