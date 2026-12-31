import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { MapViewer } from "../src/js/MapViewer";
import { Map as BlueMap } from "../src/js/map/Map";

vi.mock("three/addons/capabilities/WebGL", () => ({
  default: { isWebGL2Available: () => true },
}));
vi.mock("three", async (original) => ({
  ...(await original()),
  WebGLRenderer: class {
    domElement = {};
    setSize = vi.fn();
    setPixelRatio = vi.fn();
    initTexture = vi.fn();
    dispose = vi.fn();
    forceContextLoss = vi.fn();
  },
}));
vi.mock("../src/js/util/Utils", () => ({
  htmlToElement: () => ({ appendChild: vi.fn(), remove: vi.fn() }),
  dispatchEvent: vi.fn(),
  alert: vi.fn(),
}));
vi.mock("../src/js/util/Stats", () => ({
  default: class {
    hide() {}
  },
}));
vi.mock("../src/js/util/CSS2DRenderer", () => ({
  CSS2DRenderer: class {
    domElement = { style: {} };
    setSize() {}
  },
}));
vi.mock("../src/js/markers/MarkerSet", () => ({
  MarkerSet: class {
    clear = vi.fn();
  },
}));

let viewer;
let root;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn(() => 42),
  );
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  root = Object.assign(new EventTarget(), {
    clientWidth: 400,
    clientHeight: 300,
    appendChild: vi.fn(),
  });
  viewer = new MapViewer(root);
});

afterEach(() => {
  viewer.dispose();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("stops drawing, detaches controls and releases its own canvas and context once", () => {
  const controls = { stop: vi.fn() };
  viewer.controlsManager.controls = controls;
  viewer.dispose();
  viewer.dispose();
  window.dispatchEvent(new Event("resize"));
  root.dispatchEvent(new Event("bluemapCameraMoved"));
  root.dispatchEvent(new Event("bluemapTileLoaded"));
  viewer.renderLoop(100);
  expect(viewer.renderer.setSize).toHaveBeenCalledOnce();
  expect(controls.stop).toHaveBeenCalledOnce();
  expect(controls.stop).toHaveBeenCalledBefore(viewer.renderer.dispose);
  expect(requestAnimationFrame).toHaveBeenCalledOnce();
  expect(cancelAnimationFrame).toHaveBeenCalledWith(42);
  expect(viewer.container.remove).toHaveBeenCalledOnce();
  expect(viewer.renderer.dispose).toHaveBeenCalledOnce();
  expect(viewer.renderer.forceContextLoss).toHaveBeenCalledOnce();
  expect(viewer.markers.clear).toHaveBeenCalledOnce();
});

it.each(["resolve", "reject"])("ignores a pending map's late %s after unmount", async (settle) => {
  const request = Promise.withResolvers();
  const map = new BlueMap("world", "", "");
  map.load = () => request.promise;
  const loading = viewer.switchMap(map);
  viewer.dispose();
  request[settle](new Error("obsolete request"));
  await loading;
  expect(viewer.renderer.initTexture).not.toHaveBeenCalled();
  expect(viewer.data.mapState).toBe("unloaded");
  expect(viewer.data.map).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
});

it("does not rebuild tile managers from late texture data after an unload", async () => {
  const textures = Promise.withResolvers();
  const map = new BlueMap("world", "", "");
  map.loadSettings = vi.fn().mockResolvedValue({});
  map.loadTexturesFile = () => textures.promise;
  const material = vi.spyOn(map, "createHiresMaterial");
  const loading = map.load("", "", "", "", {});
  map.unload();
  textures.resolve([]);
  await loading;
  expect(material).not.toHaveBeenCalled();
  expect(map.isLoaded).toBe(false);
});

it("discards stale world settings even if the file finishes loading successfully", async () => {
  const pending = Promise.withResolvers();
  const map = new BlueMap("world", "", "");
  map.loadSettingsFile = () => pending.promise;
  const done = map.loadSettings();
  map.unload();
  pending.resolve({ name: "stale" });
  await done;
  expect(map.data.name).toBe("world");
});
