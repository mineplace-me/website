import { afterEach, expect, it, vi } from "vite-plus/test";
import { Group } from "three";
import { TileManager } from "../src/js/map/TileManager";
import { dispatchEvent } from "../src/js/util/Utils";

vi.mock("../src/js/util/Utils", () => ({
  hashTile: (x, z) => `${x}:${z}`,
  dispatchEvent: vi.fn(),
}));
vi.mock("../src/js/map/TileMap", () => ({
  TileMap: class {
    setAll() {}
    setTile() {}
  },
}));

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

function start(load) {
  vi.useFakeTimers();
  const manager = new TileManager({ load });
  manager.unloaded = false;
  // Observe the queue continuation without starting a second request.
  manager.loadCloseTiles = vi.fn();
  expect(manager.tryLoadTile(0, 0)).toBe(true);
  return manager;
}

it("notifies the renderer when a model joins the scene", async () => {
  const model = new Group();
  const manager = start(async () => model);
  await vi.runAllTimersAsync();
  expect(manager.scene.children).toContain(model);
  expect(dispatchEvent).toHaveBeenCalledExactlyOnceWith(manager.events, "bluemapTileLoaded", {
    tileManager: manager,
    tile: manager.tiles.get("0:0"),
  });
});

it("continues loading after a missing tile without waking the renderer", async () => {
  const manager = start(async () => {
    throw new Error("No tile");
  });
  await vi.runAllTimersAsync();
  expect(dispatchEvent).not.toHaveBeenCalled();
  expect(manager.currentlyLoading).toBe(0);
  expect(manager.loadCloseTiles).toHaveBeenCalledOnce();
});

it("does not announce a tile discarded during loading", async () => {
  const manager = start(async () => new Group());
  manager.unload();
  await vi.runAllTimersAsync();
  expect(manager.scene.children).toHaveLength(0);
  expect(manager.currentlyLoading).toBe(0);
  expect(dispatchEvent).not.toHaveBeenCalled();
});
