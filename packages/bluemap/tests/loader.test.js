import { afterEach, expect, it, vi } from "vite-plus/test";
import { FileLoader } from "three";
import { PRBMLoader } from "../src/js/map/hires/PRBMLoader";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("loads binary geometry through the Three.js file loader", () => {
  const file = new Uint8Array([1, 0, 0, 0, 0, 0, 0, 0]);
  const load = vi.spyOn(FileLoader.prototype, "load").mockImplementation(function (url, onLoad) {
    expect(this.responseType).toBe("arraybuffer");
    onLoad(file.buffer);
  });
  const onLoad = vi.fn();
  new PRBMLoader().load("tile.prbm", onLoad);

  expect(load).toHaveBeenCalledOnce();
  expect(onLoad).toHaveBeenCalledWith(expect.objectContaining({ isBufferGeometry: true }));
});

it("compares marker data with a shadowed hasOwnProperty", async () => {
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => null }) });
  const { deepEquals } = await import("../src/js/util/Utils");
  const data = { hasOwnProperty: "marker", x: 2 };

  expect(deepEquals(data, { ...data })).toBe(true);
  expect(deepEquals(data, { ...data, x: 3 })).toBe(false);
});
