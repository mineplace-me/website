import { expect, it, vi } from "vite-plus/test";
import { loadMapLocation } from "../src/js/util/MapLocation";

function setup() {
  const world = { hasView: (mode) => ["flat", "free", "perspective"].includes(mode) };
  const other = { hasView: (mode) => mode === "flat" };
  const controls = { controls: "active", position: { set: vi.fn() }, distance: 42 };
  const app = {
    mapsMap: new Map([
      ["world", world],
      ["other", other],
    ]),
    mapViewer: { map: world, controlsManager: controls, updateLoadedMapArea: vi.fn() },
    switchMap: vi.fn(async (id) => {
      app.mapViewer.map = app.mapsMap.get(id);
    }),
    setFreeFlight: vi.fn(),
    setFlatView: vi.fn(),
    setPerspectiveView: vi.fn(),
    updatePageAddress: vi.fn(),
  };
  return { app, controls };
}

it.each([
  "missing:1:2:3:5:0:0:0:1:flat",
  "other:1:2:3:5:0:0:0:0:free",
  "other:1:2:3:5:0:0:1:flat",
  "other:1:2:3blocks:5:0:0:0:1:flat",
  "other:1::3:5:0:0:0:1:flat",
  "other:1:2:3:5:Infinity:0:0:1:flat",
  "other:1:2:3:-5:0:0:0:1:flat",
  "other:1:2:3:5:0:0:0:2:flat",
])("rejects %s without disturbing the current map", async (hash) => {
  const { app, controls } = setup();
  expect(await loadMapLocation(app, hash)).toBe(false);
  expect(app.switchMap).not.toHaveBeenCalled();
  expect(controls.controls).toBe("active");
  expect(controls.position.set).not.toHaveBeenCalled();
  expect(controls.distance).toBe(42);
  expect(app.updatePageAddress).not.toHaveBeenCalled();
});

it("handles a failed world switch without disabling the camera", async () => {
  const { app, controls } = setup();
  app.switchMap.mockRejectedValue(new Error("Unavailable"));
  expect(await loadMapLocation(app, "other:1:2:3:5:0:0:0:1:flat")).toBe(false);
  expect(controls.controls).toBe("active");
  expect(app.setFlatView).not.toHaveBeenCalled();
});

it("retains world-only addresses and their default camera", async () => {
  const { app, controls } = setup();
  expect(await loadMapLocation(app, "other")).toBe(true);
  expect(app.switchMap).toHaveBeenCalledWith("other");
  expect(controls.position.set).not.toHaveBeenCalled();
});

it("applies the complete camera after switching to a supported view", async () => {
  const { app, controls } = setup();
  expect(await loadMapLocation(app, "other:-1:0:3.5:100:0.1:0:0:1:flat")).toBe(true);
  expect(app.switchMap).toHaveBeenCalledWith("other");
  expect(app.setFlatView).toHaveBeenCalledWith(0);
  expect(controls.position.set).toHaveBeenCalledWith(-1, 0, 3.5);
  expect(controls).toMatchObject({ distance: 100, rotation: 0.1, angle: 0, tilt: 0, ortho: 1 });
  expect(app.mapViewer.updateLoadedMapArea).toHaveBeenCalledOnce();
  expect(app.updatePageAddress).toHaveBeenCalledOnce();
});

it("restores free flight with zero distance and wraps rotations", async () => {
  const { app, controls } = setup();
  expect(await loadMapLocation(app, "world:1:80:3:0:12.7:1.57:0:0:free")).toBe(true);
  expect(app.switchMap).not.toHaveBeenCalled();
  expect(app.setFreeFlight).toHaveBeenCalledWith(0, 80);
  expect(controls.distance).toBe(0);
  expect(controls.rotation).toBeCloseTo(12.7 - 4 * Math.PI);
});

it("does not apply a stale camera if another world became active during the switch", async () => {
  const { app, controls } = setup();
  app.switchMap.mockResolvedValue(undefined);
  expect(await loadMapLocation(app, "other:1:2:3:5:0:0:0:1:flat")).toBe(false);
  expect(app.setFlatView).not.toHaveBeenCalled();
  expect(controls.position.set).not.toHaveBeenCalled();
});

it("applies only the latest view when two links target a world still loading", async () => {
  const { app, controls } = setup();
  const started = Promise.withResolvers();
  const loading = Promise.withResolvers();
  app.switchMap.mockImplementation(async (id) => {
    // MapViewer publishes the map before its textures and default camera are ready.
    app.mapViewer.map = app.mapsMap.get(id);
    started.resolve();
    await loading.promise;
  });

  const first = loadMapLocation(app, "other:1:2:3:5:0:0:0:1:flat");
  await started.promise;
  const latest = loadMapLocation(app, "other:4:5:6:5:0:0:0:1:flat");
  loading.resolve();

  expect(await Promise.all([first, latest])).toEqual([false, true]);
  expect(app.switchMap).toHaveBeenCalledOnce();
  expect(controls.position.set).toHaveBeenCalledExactlyOnceWith(4, 5, 6);
});
