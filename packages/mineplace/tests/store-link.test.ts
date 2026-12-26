import { afterEach, expect, it, vi } from 'vite-plus/test';
import { onGet } from '../src/routes/store';
import { consumeStoreLink, storeLink } from '../src/store-link';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('returns cancelled checkouts to the store without forwarding provider parameters', () => {
  const redirect = vi.fn(() => new Error('Redirect'));
  expect(() =>
    onGet({ redirect } as unknown as Parameters<typeof onGet>[0])
  ).toThrow('Redirect');
  expect(redirect).toHaveBeenCalledExactlyOnceWith(302, storeLink);
});

it('opens the store once and preserves the view and unrelated parameters', () => {
  const url = new URL(storeLink, 'https://mineplace.me');
  url.searchParams.append('lang', 'en');
  url.hash = '#world:12:64:1:5:0:0:0:1:flat';
  const state = { index: 3 };
  const location = { href: url.href };
  const replaceState = vi.fn((_, __, next: URL) => {
    location.href = next.href;
  });
  vi.stubGlobal('window', { location, history: { state, replaceState } });
  expect(consumeStoreLink()).toBe(true);
  expect(location.href).toBe(
    'https://mineplace.me/?lang=en#world:12:64:1:5:0:0:0:1:flat'
  );
  expect(replaceState.mock.calls[0][0]).toBe(state);
  expect(consumeStoreLink()).toBe(false);
  expect(replaceState).toHaveBeenCalledOnce();
});

it('leaves ordinary visits alone', () => {
  vi.stubGlobal('window', {
    location: { href: 'https://mineplace.me/?store=0' },
  });
  expect(consumeStoreLink()).toBe(false);
});
