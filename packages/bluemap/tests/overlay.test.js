import { afterAll, beforeAll, expect, it, vi } from "vite-plus/test";
import { Vector3 } from "three";

vi.mock("../src/App.vue", () => ({ default: {} }));
vi.mock("../src/js/BlueMap", () => ({}));
vi.mock("../src/i18n", () => ({ loadLanguageSettings: vi.fn(), i18nModule: {} }));
vi.mock("vue", () => ({
  createApp: () => ({
    config: { globalProperties: {} },
    use: vi.fn(),
    mount: () => ({ $nextTick: vi.fn() }),
  }),
}));
vi.mock("../src/js/BlueMapApp", () => ({
  BlueMapApp: class {
    mapViewer = {
      controlsManager: {
        position: new Vector3(1.5, 2, 3),
        controls: { stopFollowingPlayerMarker: vi.fn() },
      },
    };
    load() {}
  },
}));

beforeAll(async () => {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", { getElementById: vi.fn() });
  const { default: module } = await import("../src/main");
  await module.load({});
});

afterAll(() => {
  vi.unstubAllGlobals();
  delete String.prototype.includesCI;
});

it("moves only the edited axis and releases any followed player", () => {
  const bridge = window.BlueMapBridge;
  const manager = window.bluemap.mapViewer.controlsManager;
  const target = manager.position;
  bridge.setPosition({ z: -7 });
  expect(manager.position).toBe(target);
  expect(bridge.getPosition()).toEqual({ x: 1.5, y: 2, z: -7 });
  expect(manager.controls.stopFollowingPlayerMarker).toHaveBeenCalledOnce();
});

it("accepts a player position and rejects non-finite edits atomically", () => {
  const bridge = window.BlueMapBridge;
  const player = { x: -10, y: 70, z: 0 };
  bridge.setPosition(player);
  bridge.setPosition({ x: 4, z: NaN });
  bridge.setPosition({ y: Infinity });
  expect(bridge.getPosition()).toEqual(player);
});
