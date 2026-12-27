import { expect, it } from "vite-plus/test";
import { getViewHash } from "../src/js/util/ViewHash";

it("skips uninitialized maps", () => {
  expect(getViewHash({ map: null }, "flat")).toBeNull();
});

it("serializes the current target, zoom, orientation and mode at BlueMap precision", () => {
  const viewer = {
    map: { data: { id: "world" } },
    controlsManager: {
      position: { x: -4.6, y: 65, z: 10.1 },
      distance: 201.2,
      rotation: 0.464,
      angle: 1.567,
      tilt: 0,
      ortho: 0,
    },
  };
  expect(getViewHash(viewer, "perspective")).toBe("#world:-5:65:10:201:0.46:1.57:0:0:perspective");
  viewer.controlsManager.position.x = 27;
  viewer.controlsManager.distance = 0;
  expect(getViewHash(viewer, "free")).toBe("#world:27:65:10:0:0.46:1.57:0:0:free");
});
