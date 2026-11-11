import { useEffect, useId, useLayoutEffect, useSyncExternalStore } from 'react';
export class DisplayQueue {
  private entries = new Map<string, number>();
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private listeners = new Set<() => void>();
  active = (): string => {
    let result = '',
      priority = -Infinity;
    for (const [id, value] of this.entries)
      if (value > priority) {
        result = id;
        priority = value;
      }
    return result;
  };
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  private emit() {
    for (const listener of this.listeners) listener();
  }
  add(id: string, priority = 0) {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.entries.set(id, priority);
    this.emit();
  }
  remove(id: string, delay = 0) {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    const remove = () => {
      this.entries.delete(id);
      this.timers.delete(id);
      this.emit();
    };
    if (delay) this.timers.set(id, setTimeout(remove, delay));
    else remove();
  }
}
const queues = { dialog: new DisplayQueue(), toast: new DisplayQueue() };
export function useDisplaySlot(kind: keyof typeof queues, open: boolean, priority = 0): boolean {
  const id = useId(),
    queue = queues[kind];
  const active = useSyncExternalStore(queue.subscribe, queue.active, queue.active);
  useLayoutEffect(() => {
    if (!open) return;
    queue.add(id, priority);
    return () => queue.remove(id, 190);
  }, [id, open, priority, queue]);
  useEffect(() => () => queue.remove(id), [id, queue]);
  return open && (!active || active === id);
}
