import type { BlueMapBridgeApi } from './types/bluemap';

// Player search, camera editing and live links are Mineplace bridge extensions.
export function mapCapabilities(
  bridge: Pick<BlueMapBridgeApi, 'getPlayers' | 'setPosition' | 'getViewHash'>
) {
  const position = typeof bridge.setPosition === 'function';
  return {
    players: position && typeof bridge.getPlayers === 'function',
    position,
    link: typeof bridge.getViewHash === 'function',
  };
}

// BlueMap can mount its retry UI without loading a world. Its standard
// refresh also resolves with no result on both success and failure.
export async function loadWorld<T>(
  container: EventTarget,
  load: () => Promise<T>
) {
  let changed = false;
  const loaded = () => {
    changed = true;
  };
  container.addEventListener('bluemapMapChanged', loaded);
  try {
    const result = await load();
    const success = typeof result === 'boolean' ? result : changed;
    if (!success) throw new Error('BlueMap could not load the world');
    return result;
  } finally {
    container.removeEventListener('bluemapMapChanged', loaded);
  }
}
