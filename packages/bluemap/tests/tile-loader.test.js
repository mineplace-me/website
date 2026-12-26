import { expect, it, vi } from "vite-plus/test";
import { Texture } from "three";
import { TileLoader } from "../src/js/map/TileLoader";
import { LowresTileLoader } from "../src/js/map/LowresTileLoader";

vi.mock("../src/js/util/Utils", () => ({ pathFromCoords: () => "x0/z0" }));

const settings = {
  tileSize: { x: 16, z: 16 },
  translate: { x: 0, z: 0 },
  scale: { x: 1, z: 1 },
  lodFactor: 2,
};

function highResolution(data, blocker) {
  const loader = new TileLoader("/tiles/", undefined, settings, blocker);
  vi.spyOn(loader.fileLoader, "load").mockImplementation((url, onLoad) => onLoad(data));
  return loader;
}

it("rejects malformed geometry and can load the next tile", async () => {
  const bytes = new Uint8Array(8);
  const loader = highResolution(bytes.buffer);
  await expect(loader.load(0, 0)).rejects.toThrow("Invalid format version");
  bytes[0] = 1;
  const mesh = await loader.load(0, 0);
  expect(mesh.userData.tileType).toBe("hires");
  mesh.geometry.dispose();
});

it("propagates blocker failures before decoding geometry", async () => {
  const blocker = vi.fn().mockRejectedValue(new Error("stopped"));
  const loader = highResolution(null, blocker);
  await expect(loader.load(0, 0)).rejects.toThrow("stopped");
});

it.each([true, false])(
  "releases unused textures on cancellation or failure (%s)",
  async (cancel) => {
    const blocker = cancel ? undefined : vi.fn().mockRejectedValue(new Error("stopped"));
    const loader = new LowresTileLoader("/tiles/", settings, 1, "", "", {}, blocker);
    const texture = new Texture();
    const dispose = vi.spyOn(texture, "dispose");
    vi.spyOn(loader.textureLoader, "load").mockImplementation((url, onLoad) => onLoad(texture));
    const request = loader.load(0, 0, () => cancel);

    if (cancel) await expect(request).rejects.toMatchObject({ status: "cancelled" });
    else await expect(request).rejects.toThrow("stopped");
    expect(dispose).toHaveBeenCalledOnce();
    loader.geometry.dispose();
  },
);
