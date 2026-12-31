import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { BlueMapApp } from "../src/js/BlueMapApp";

vi.mock("../src/js/BlueMap", () => ({}));
vi.mock("../src/i18n", () => ({ i18n: {} }));
vi.mock("../src/js/util/Utils", () => ({ alert: vi.fn() }));
vi.mock("../src/js/map/Map", () => ({ Map: class {} }));
vi.mock("../src/js/PopupMarker", () => ({ PopupMarker: class {} }));
vi.mock("../src/js/markers/MarkerSet", () => ({
  MarkerSet: class {
    data = {};
    add() {}
  },
}));
vi.mock("../src/js/markers/PlayerMarkerManager", () => ({ PlayerMarkerManager: class {} }));
vi.mock("../src/js/markers/NormalMarkerManager", () => ({ NormalMarkerManager: class {} }));
vi.mock("../src/js/controls/map/MapControls", () => ({
  MapControls: class {
    hammer = { destroy: vi.fn() };
  },
}));
vi.mock("../src/js/controls/freeflight/FreeFlightControls", () => ({
  FreeFlightControls: class {
    hammer = { destroy: vi.fn() };
    mouseRotate = {};
    mouseAngle = {};
  },
}));
vi.mock("../src/js/MapViewer", () => ({
  MapViewer: class {
    renderer = {};
    markers = { add: vi.fn() };
    switchMap = vi.fn();
    dispose = vi.fn();
  },
}));

let app;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", new EventTarget());
  app = new BlueMapApp(new EventTarget());
  app.settings = { useCookies: false };
  app.loadUserSettings = vi.fn();
  app.loadMaps = vi.fn().mockResolvedValue([]);
  app.loadPageAddress = vi.fn().mockResolvedValue(true);
  app.updatePageAddress = vi.fn();
});

afterEach(() => {
  app.dispose();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("releases every listener and both sets of controls and stops scheduled work", async () => {
  app.mapInteraction = vi.fn();
  app.followPlayerMarkerWorld = vi.fn();
  app.playerMarkerManager = { dispose: vi.fn() };
  app.markerFileManager = { dispose: vi.fn() };
  app.viewAnimation = { cancel: vi.fn() };
  await app.load();
  app.events.dispatchEvent(new Event("bluemapCameraMoved"));
  expect(vi.getTimerCount()).toBe(2);
  app.dispose();
  app.dispose();
  document.fullscreenElement = {};
  app.mainMenu.openPage();
  document.dispatchEvent(new Event("fullscreenchange"));
  window.dispatchEvent(new Event("hashchange"));
  app.events.dispatchEvent(new Event("bluemapCameraMoved"));
  app.events.dispatchEvent(new Event("bluemapMapInteraction"));
  await vi.advanceTimersByTimeAsync(3000);
  expect(app.mainMenu.isOpen).toBe(true);
  expect(app.loadPageAddress).toHaveBeenCalledOnce();
  expect(app.updatePageAddress).not.toHaveBeenCalled();
  expect(app.mapInteraction).not.toHaveBeenCalled();
  expect(app.followPlayerMarkerWorld).not.toHaveBeenCalled();
  expect(app.playerMarkerManager.dispose).toHaveBeenCalledOnce();
  expect(app.markerFileManager.dispose).toHaveBeenCalledOnce();
  expect(app.mapViewer.dispose).toHaveBeenCalledOnce();
  expect(app.mapControls.hammer.destroy).toHaveBeenCalledOnce();
  expect(app.freeFlightControls.hammer.destroy).toHaveBeenCalledOnce();
  expect(app.viewAnimation.cancel).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it("does not restart polling after a pending player lookup completes", async () => {
  const lookup = Promise.withResolvers();
  app.followPlayerMarkerWorld = () => lookup.promise;
  const update = app.update();
  app.dispose();
  lookup.resolve();
  await update;
  expect(vi.getTimerCount()).toBe(0);
});

it("only starts one set of marker pollers for overlapping reloads of the same world", async () => {
  const map = { hasView: () => true };
  app.mapsMap.set("world", map);
  app.mapViewer.map = map;
  app.resetCamera = vi.fn();
  app.initPlayerMarkerManager = vi.fn();
  app.initMarkerFileManager = vi.fn();
  const slow = Promise.withResolvers();
  app.mapViewer.switchMap.mockReturnValueOnce(slow.promise);
  const first = app.switchMap("world");
  await app.switchMap("world");
  slow.resolve();
  await first;
  expect(app.resetCamera).toHaveBeenCalledOnce();
  expect(app.initPlayerMarkerManager).toHaveBeenCalledOnce();
  expect(app.initMarkerFileManager).toHaveBeenCalledOnce();
});

it("disposes maps that finish loading after the app was closed", async () => {
  const started = Promise.withResolvers();
  const loading = Promise.withResolvers();
  const map = { dispose: vi.fn() };
  app.loadMaps.mockImplementation(() => {
    started.resolve();
    return loading.promise;
  });
  const done = app.load();
  await started.promise;
  app.dispose();
  loading.resolve([map]);
  await done;
  expect(map.dispose).toHaveBeenCalledOnce();
  expect(app.loadPageAddress).not.toHaveBeenCalled();
  expect(app.mapsMap.size).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});
