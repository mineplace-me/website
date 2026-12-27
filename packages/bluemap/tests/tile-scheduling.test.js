import { afterEach, expect, it, vi } from "vite-plus/test";
import { TileManager } from "../src/js/map/TileManager";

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
});

function scan(x, z, width, height) {
  const manager = new TileManager({});
  const visited = new Set();
  manager.loadCloseTiles = vi.fn();
  let checks = 0;
  manager.tryLoadTile = (a, b) => {
    checks++;
    const key = `${a}:${b}`;
    if (visited.has(key)) return false;
    visited.add(key);
    return true;
  };
  manager.loadAroundTile(x, z, width, height);
  while (manager.loadNextTile()) {
    // Repeated requests for the same area must not restart the scan.
    manager.loadAroundTile(x, z, width, height);
  }
  return { manager, visited, checks };
}

it.each([
  [1, 1],
  [3, 6],
  [7, 2],
  [20, 20],
])("visits each tile once for radii %i, %i", (width, height) => {
  const { checks, visited } = scan(-3, 2, width, height);
  const count = (2 * width + 1) * (2 * height + 1);
  expect(visited.size).toBe(count);
  expect(checks).toBe(count);
  expect([...visited].slice(0, 5)).toEqual(["-3:2", "-2:2", "-2:3", "-3:3", "-4:3"]);
  for (let x = -width; x <= width; x++) {
    for (let z = -height; z <= height; z++) {
      expect(visited.has(`${x - 3}:${z + 2}`)).toBe(true);
    }
  }
});

it("starts a new scan after moving, resizing or unloading", () => {
  const { manager, visited } = scan(0, 0, 1, 1);
  manager.loadAroundTile(0, 0, 2, 1);
  expect(manager.loadNextTile()).toBe(true);
  expect(visited.size).toBe(10);
  manager.loadAroundTile(10, 9, 1, 1);
  expect(manager.loadNextTile()).toBe(true);
  expect(visited.has("10:9")).toBe(true);
  manager.unload();
  expect(manager.loadNextTile()).toBe(false);
  visited.clear();
  manager.loadAroundTile(10, 9, 1, 1);
  expect(manager.loadNextTile()).toBe(true);
  expect([...visited]).toEqual(["10:9"]);
});

it("waits for a free slot and cancels scheduling on unload", async () => {
  vi.useFakeTimers();
  const pending = Promise.withResolvers();
  const load = vi
    .fn()
    .mockReturnValueOnce(pending.promise)
    .mockImplementation(() => new Promise(() => {}));
  const manager = new TileManager({ load });
  manager.loadAroundTile(0, 0, 3, 3);
  await vi.advanceTimersByTimeAsync(5000);
  expect(load).toHaveBeenCalledTimes(8);
  pending.reject(new Error("missing tile"));
  await vi.advanceTimersByTimeAsync(10);
  expect(load).toHaveBeenCalledTimes(9);
  manager.unload();
  expect(vi.getTimerCount()).toBe(0);
});
