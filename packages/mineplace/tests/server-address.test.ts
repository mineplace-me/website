import { afterEach, expect, it, vi } from 'vite-plus/test';
import { copyServerAddress } from '../src/components/server-address';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('copies only the Minecraft hostname and waits for the write to succeed', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  expect(await copyServerAddress()).toBe('copied');
  expect(writeText).toHaveBeenCalledExactlyOnceWith('play.mineplace.me');
});

it('offers manual copying when the API is unavailable or blocked', async () => {
  vi.stubGlobal('navigator', {});
  expect(await copyServerAddress()).toBe('manual');
  vi.stubGlobal('navigator', {
    get clipboard() {
      throw new Error('Access denied');
    },
  });
  expect(await copyServerAddress()).toBe('manual');
});

it('offers manual copying on rejected writes and permits another attempt', async () => {
  const writeText = vi
    .fn()
    .mockRejectedValueOnce(new Error('Denied'))
    .mockResolvedValueOnce(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  expect(await copyServerAddress()).toBe('manual');
  expect(await copyServerAddress()).toBe('copied');
  expect(writeText).toHaveBeenCalledTimes(2);
});
