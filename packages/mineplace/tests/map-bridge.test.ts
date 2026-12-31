import { expect, it, vi } from 'vite-plus/test';
import { mapCapabilities, loadWorld } from '../src/map-bridge';

it('only enables actions that the mounted map supports', () => {
  expect(mapCapabilities({})).toEqual({
    players: false,
    position: false,
    link: false,
  });
  expect(mapCapabilities({ getPlayers: () => [] }).players).toBe(false);
  expect(
    mapCapabilities({
      getPlayers: () => [],
      setPosition: vi.fn(),
      getViewHash: () => null,
    })
  ).toEqual({ players: true, position: true, link: true });
});

it('requires a loaded world even when the UI mount returns a disposer', async () => {
  const container = new EventTarget();
  const dispose = vi.fn();
  await expect(
    loadWorld(container, () => Promise.resolve(dispose))
  ).rejects.toThrow();
  expect(
    await loadWorld(container, () => {
      container.dispatchEvent(new Event('bluemapMapChanged'));
      return Promise.resolve(dispose);
    })
  ).toBe(dispose);
});

it('recognizes a refresh that only signals success on the mounted container', async () => {
  const container = new EventTarget();
  const other = new EventTarget();
  await loadWorld(container, async () => {
    await Promise.resolve();
    container.dispatchEvent(new Event('bluemapMapChanged'));
  });
  await expect(
    loadWorld(container, () => {
      other.dispatchEvent(new Event('bluemapMapChanged'));
      return Promise.resolve();
    })
  ).rejects.toThrow();
});

it('respects explicit refresh results and cleans listeners on rejection', async () => {
  const container = new EventTarget();
  const remove = vi.spyOn(container, 'removeEventListener');
  await expect(loadWorld(container, () => Promise.resolve(true))).resolves.toBe(
    true
  );
  await expect(
    loadWorld(container, () => {
      container.dispatchEvent(new Event('bluemapMapChanged'));
      return Promise.resolve(false);
    })
  ).rejects.toThrow();
  await expect(
    loadWorld(container, () => Promise.reject(new Error('offline')))
  ).rejects.toThrow('offline');
  expect(remove).toHaveBeenCalledTimes(3);
});
