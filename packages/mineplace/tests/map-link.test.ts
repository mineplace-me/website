import { afterEach, expect, it, vi } from 'vite-plus/test';
import { copyMapLink } from '../src/map-link';

const hash = '#world:5:64:123:450:0.2:0:0:1:flat';
function setup() {
  const writeText = vi.fn().mockResolvedValue(undefined);
  const getViewHash = vi.fn().mockReturnValue(hash);
  vi.stubGlobal('window', {
    location: {
      origin: 'https://mineplace.me',
      pathname: '/',
      search: '?qaction=checkout',
      hash: '#old',
    },
    BlueMapBridge: { getViewHash },
  });
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  return { writeText, getViewHash };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it('copies a fresh camera link without the previous hash or query parameters', async () => {
  const { writeText } = setup();
  expect(await copyMapLink()).toEqual({ status: 'copied' });
  expect(writeText).toHaveBeenCalledExactlyOnceWith(
    'https://mineplace.me/' + hash
  );
});

it('does not copy an unrelated URL while BlueMap loads', async () => {
  const { writeText, getViewHash } = setup();
  getViewHash.mockReturnValue(null);
  expect(await copyMapLink()).toEqual({ status: 'unavailable' });
  vi.stubGlobal('window', {});
  expect(await copyMapLink()).toEqual({ status: 'unavailable' });
  expect(writeText).not.toHaveBeenCalled();
});

it('returns a selectable link when clipboard permission is denied', async () => {
  const { writeText } = setup();
  writeText.mockRejectedValue(new Error('Denied'));
  expect(await copyMapLink()).toEqual({
    status: 'manual',
    link: 'https://mineplace.me/' + hash,
  });
});
