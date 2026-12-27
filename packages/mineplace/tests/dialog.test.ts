import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import type { Signal } from '@qwik.dev/core';
import { syncDialog } from '../src/components/dialog';

function setup() {
  const dialog = Object.assign(new EventTarget(), {
    open: false,
    showModal: vi.fn(() => {
      dialog.open = true;
    }),
    close: vi.fn(() => {
      dialog.open = false;
    }),
  });
  const visible = { value: false } as Signal<boolean>;
  const sync = (open: boolean) =>
    syncDialog(dialog as unknown as HTMLDialogElement, visible, open);
  return { dialog, visible, sync };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
    setTimeout(() => callback(16), 16)
  );
  vi.stubGlobal('cancelAnimationFrame', clearTimeout);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('skips timers and listeners for an initially closed dialog', () => {
  const { dialog, sync } = setup();
  const listen = vi.spyOn(dialog, 'addEventListener');
  expect(sync(false)).toBeUndefined();
  expect(listen).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it('cancels the pending entrance frame when closed immediately', () => {
  const { dialog, visible, sync } = setup();
  const cancelOpening = sync(true);
  expect(dialog.open).toBe(true);
  cancelOpening?.();
  sync(false);
  vi.advanceTimersByTime(299);
  expect(visible.value).toBe(false);
  expect(dialog.open).toBe(true);
  vi.advanceTimersByTime(1);
  expect(dialog.open).toBe(false);
});

it('cancels delayed close on reopen without opening the dialog twice', () => {
  const { dialog, visible, sync } = setup();
  const cancelOpening = sync(true);
  vi.advanceTimersByTime(16);
  expect(visible.value).toBe(true);
  cancelOpening?.();
  const cancelClosing = sync(false);
  expect(visible.value).toBe(false);
  vi.advanceTimersByTime(100);
  cancelClosing?.();
  const dispose = sync(true);
  vi.runAllTimers();
  expect(dialog.showModal).toHaveBeenCalledTimes(1);
  expect(dialog.close).not.toHaveBeenCalled();
  expect(visible.value).toBe(true);
  dispose?.();
});

it('keeps typing away from map shortcuts and releases listeners on cleanup', () => {
  const { dialog, sync } = setup();
  const key = (name: string) => {
    const event = Object.assign(new Event('keydown'), { key: name });
    const stop = vi.spyOn(event, 'stopPropagation');
    dialog.dispatchEvent(event);
    return stop;
  };
  const cancel = sync(true);
  expect(key('w')).toHaveBeenCalledOnce();
  expect(key('Escape')).not.toHaveBeenCalled();
  cancel?.();
  expect(key('w')).not.toHaveBeenCalled();
  const dispose = sync(false);
  expect(key('w')).toHaveBeenCalledOnce();
  dispose?.();
  expect(vi.getTimerCount()).toBe(0);
  expect(key('w')).not.toHaveBeenCalled();
});
