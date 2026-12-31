// src/components/Bluemap.tsx
import {
  component$,
  createContextId,
  noSerialize,
  type PropsOf,
  useContext,
  useSignal,
  useVisibleTask$,
} from '@qwik.dev/core';
import type { MapStore } from '~/types';

export const MapStoreContext = createContextId<MapStore>('map-store');

export const Bluemap = component$((props: PropsOf<'div'>) => {
  const mapStore = useContext(MapStoreContext);
  const appRef = useSignal<HTMLDivElement>();
  const mapRef = useSignal<HTMLDivElement>();
  const attempt = useSignal(0);
  const modulesLoaded = useSignal(false);

  // oxlint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async ({ track, cleanup }) => {
    const retrying = track(() => attempt.value) > 0;
    const controller = new AbortController();
    const { signal } = controller;
    cleanup(() => {
      controller.abort();
      mapStore.refresh = undefined;
    });
    const fail = (error: unknown) => {
      if (signal.aborted) return;
      controller.abort();
      mapStore.refresh = undefined;
      mapStore.loadState = 'error';
      console.error('Failed to load BlueMap:', error);
    };
    try {
      // Load the UMD viewer and its bridge together, only on the client.
      const [{ loadWorld, mapCapabilities }] = await Promise.all([
        import('~/map-bridge'),
        import('bluemap'),
      ]);
      if (signal.aborted) return;

      modulesLoaded.value = true;
      const load = window.BlueMapModule?.load;
      const container = appRef.value;
      const mapContainer = mapRef.value;
      if (!load || !container || !mapContainer) {
        throw new Error('BlueMap module or mount target missing');
      }

      const dispose = await loadWorld(mapContainer, () =>
        load(container, { mapContainer, signal, onError: fail })
      );
      if (signal.aborted) return;
      const bridge = window.BlueMapBridge;
      if (!dispose || !bridge) throw new Error('Map startup was interrupted');

      // The bridge exists while settings are still loading. Read them only
      // after this mount has finished, including on a retry.
      Object.assign(mapStore.settings, bridge.getSettings());
      const syncCamera = () => {
        const mode = bridge.getMode();
        if (mode === 'flat' || mode === 'perspective' || mode === 'free') {
          if (mode !== mapStore.viewMode) mapStore.viewMode = mode;
        }

        // In map views the camera is offset from the block being targeted.
        const position = bridge.getPosition();
        if (position?.x == null || position.y == null || position.z == null)
          return;
        const x = Math.round(position.x);
        const y = Math.round(position.y);
        const z = Math.round(position.z);
        const current = mapStore.position;
        if (x !== current.x || y !== current.y || z !== current.z) {
          mapStore.position = { x, y, z };
        }
      };

      mapContainer.addEventListener('bluemapCameraMoved', syncCamera, {
        signal,
      });
      syncCamera();
      mapStore.capabilities = mapCapabilities(bridge);
      mapStore.refresh = noSerialize(async () => {
        if (signal.aborted || mapStore.loadState !== 'ready') return;
        mapStore.loadState = 'refreshing';
        try {
          await loadWorld(mapContainer, () => bridge.updateMap());
          if (signal.aborted) return;
          syncCamera();
          mapStore.loadState = 'ready';
        } catch (error) {
          fail(error);
        }
      });
      mapStore.loadState = 'ready';
      if (retrying && document.activeElement === document.body) {
        requestAnimationFrame(() => {
          if (!signal.aborted && document.activeElement === document.body)
            mapContainer.focus({ preventScroll: true });
        });
      }
    } catch (e) {
      fail(e);
    }
  });

  const { loadState } = mapStore;
  return (
    <div id="bluemap" {...props}>
      <div
        ref={mapRef}
        id="map-container"
        role="region"
        inert={loadState !== 'ready'}
        aria-busy={loadState === 'loading' || loadState === 'refreshing'}
        aria-label="Interactive map"
        aria-description="Use the arrow keys or WASD to move. In Free Flight, press Space to rise and Shift to descend."
        tabIndex={0}
        class="h-full w-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-400"
      ></div>
      <div ref={appRef} id="app" class="hidden"></div>
      {loadState !== 'ready' && (
        <div class="pointer-events-none absolute inset-0 grid place-items-center p-4">
          {loadState === 'error' ? (
            <div class="lum-card pointer-events-auto max-w-xs gap-3 p-5 text-center shadow-xl backdrop-blur-lg">
              <div role="alert">
                <h2 class="text-xl font-bold">Map unavailable</h2>
                <p class="text-lum-text-secondary mt-1 text-sm">
                  Check your connection and make sure WebGL 2 is enabled.
                </p>
              </div>
              <button
                type="button"
                class="lum-btn justify-center"
                onClick$={() => {
                  if (mapStore.loadState !== 'error') return;
                  // Browsers cache a failed module import for this document.
                  if (!modulesLoaded.value || !window.BlueMapModule?.load)
                    return window.location.reload();
                  mapStore.loadState = 'loading';
                  attempt.value++;
                }}
              >
                Retry map
              </button>
            </div>
          ) : (
            <p
              class="lum-card px-4 py-3 shadow-lg backdrop-blur-lg"
              role="status"
            >
              {loadState === 'refreshing' ? 'Refreshing map…' : 'Loading map…'}
            </p>
          )}
        </div>
      )}
    </div>
  );
});
