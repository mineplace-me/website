// Global types for BlueMap bridge exposed by bluemap package
export interface BlueMapBridgeApi {
  setPerspectiveView: (transition?: number, minDistance?: number) => void;
  setFlatView: (transition?: number, minDistance?: number) => void;
  setFreeFlight: (transition?: number, targetY?: number) => void;
  getPlayers?: () => import('./index').MapStore['players'];
  getMode: () => string | undefined;
  getPosition: () => { x?: number; y?: number; z?: number };
  setPosition?: (position: { x?: number; y?: number; z?: number }) => void;
  updateMap: () => Promise<boolean | void>;
  setSuperSampling: (v: number) => void;
  setHiresDistance: (v: number) => void;
  setLowresDistance: (v: number) => void;
  setMouseSensitivity: (v: number) => void;
  setInvertMouse: (flag: boolean) => void;
  setPauseTileLoading: (flag: boolean) => void;
  setChunkBorders: (flag: boolean) => void;
  setDebug: (flag: boolean) => void;
  setSunlightStrength: (v: number) => void;
  cycleSunlightStrength: () => void;
  getViewHash?: () => string | null;
  getSettings: () => {
    hiresSliderMin?: number;
    hiresSliderMax?: number;
    lowresSliderMin?: number;
    lowresSliderMax?: number;
    superSampling: number;
    hiresDistance: number;
    lowresDistance: number;
    mouseSensitivity: number;
    invertMouse: boolean;
    pauseTileLoading: boolean;
    showChunkBorders: boolean;
    showDebug: boolean;
    sunlightStrength: number;
  };
}

declare global {
  interface Window {
    BlueMapModule?: {
      load: (
        element: HTMLElement,
        options?: {
          mapContainer?: HTMLElement;
          signal?: AbortSignal;
          onError?: (error: unknown) => void;
        }
      ) => Promise<(() => void) | undefined>;
    };
    BlueMapBridge?: BlueMapBridgeApi;
    bluemapSetFree?: BlueMapBridgeApi['setFreeFlight'];
    bluemapSetFlat?: BlueMapBridgeApi['setFlatView'];
    bluemapSetPerspective?: BlueMapBridgeApi['setPerspectiveView'];
  }
}
