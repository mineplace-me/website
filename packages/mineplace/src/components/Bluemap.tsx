// src/components/Bluemap.tsx
import { component$, useContext, useVisibleTask$ } from '@qwik.dev/core';
import { MapStoreContext } from '~/routes/index.js';

export const Bluemap = component$((props: any) => {
  const mapStore = useContext(MapStoreContext);
  // Expose simple functions on window for quick console testing (optional)
  if (typeof window !== 'undefined') {
    (window as any).bluemapSetPerspective = (t?: number, d?: number) =>
      window.BlueMapBridge?.setPerspectiveView(t, d);
    (window as any).bluemapSetFlat = (t?: number, d?: number) =>
      window.BlueMapBridge?.setFlatView(t, d);
    (window as any).bluemapSetFree = (t?: number, y?: number) =>
      window.BlueMapBridge?.setFreeFlight(t, y);
  }
  // oxlint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async ({ cleanup }) => {
    try {
      // Load the BlueMap UMD file
      await import('bluemap');

      // Access the global export
      const bluemapModule = (window as any).BlueMapModule;
      if (!bluemapModule || !bluemapModule.load) {
        console.error('BlueMap module not found or load function missing!');
        return;
      }

      const { load } = bluemapModule;

      // Ensure the container exists
      const container = document.getElementById('app');
      if (!container) {
        console.error('Bluemap container not found!');
        return;
      }

      // Ensure the map-container also exists
      const mapContainer = document.getElementById('map-container');
      if (!mapContainer) {
        console.error('Map container not found!');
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

      mapContainer.addEventListener('bluemapCameraMoved', syncCamera);
      cleanup(() => {
        mapContainer.removeEventListener('bluemapCameraMoved', syncCamera);
      });
      try {
        await load(container);
        syncCamera();
      } catch (e) {
        console.error('Bluemap mount failed!', e);
      }
    } catch (e) {
      console.error('Failed to load BlueMap:', e);
    }
  });

  return (
    <div id="bluemap" {...props}>
      <div id="map-container" class="h-full w-full"></div>
      <div id="app" class="hidden"></div>
    </div>
  );
});
