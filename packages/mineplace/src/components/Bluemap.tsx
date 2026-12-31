// src/components/Bluemap.tsx
import {
  component$,
  type PropsOf,
  useContext,
  useSignal,
  useVisibleTask$,
} from '@qwik.dev/core';
import { MapStoreContext } from '~/routes/index.js';

export const Bluemap = component$((props: PropsOf<'div'>) => {
  const mapStore = useContext(MapStoreContext);
  const appRef = useSignal<HTMLDivElement>();
  const mapRef = useSignal<HTMLDivElement>();
  // oxlint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async ({ cleanup }) => {
    const controller = new AbortController();
    const { signal } = controller;
    cleanup(() => controller.abort());
    try {
      // Load the BlueMap UMD file
      await import('bluemap');
      if (signal.aborted) return;

      const load = window.BlueMapModule?.load;
      const container = appRef.value;
      const mapContainer = mapRef.value;
      if (!load || !container || !mapContainer) {
        console.error('BlueMap module or mount target missing');
        return;
      }

      const syncCamera = () => {
        const mode = window.BlueMapBridge?.getMode();
        if (mode === 'flat' || mode === 'perspective' || mode === 'free') {
          if (mode !== mapStore.viewMode) mapStore.viewMode = mode;
        }

        // In map views the camera is offset from the block being targeted.
        const position = window.BlueMapBridge?.getPosition();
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
      const dispose = await load(container, { mapContainer, signal });
      if (!dispose) controller.abort();
      else if (!signal.aborted) syncCamera();
    } catch (e) {
      if (!signal.aborted) console.error('Failed to load BlueMap:', e);
      controller.abort();
    }
  });

  return (
    <div id="bluemap" {...props}>
      <div
        ref={mapRef}
        id="map-container"
        role="region"
        aria-label="Interactive map"
        aria-description="Use the arrow keys or WASD to move. In Free Flight, press Space to rise and Shift to descend."
        tabIndex={0}
        class="h-full w-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-400"
      ></div>
      <div ref={appRef} id="app" class="hidden"></div>
    </div>
  );
});
