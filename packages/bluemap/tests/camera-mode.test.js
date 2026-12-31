import { afterAll, expect, it, vi } from "vite-plus/test";
import { BlueMapApp } from "../src/js/BlueMapApp";

vi.mock("hammerjs", () => ({}));
vi.mock("../src/js/BlueMap", () => ({}));
vi.mock("../src/i18n", () => ({}));
vi.hoisted(() => {
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => null }) });
});
afterAll(() => vi.unstubAllGlobals());

it.each([
  ["flat", "setFlatView", "free"],
  ["perspective", "setPerspectiveView", "flat"],
  ["free", "setFreeFlight", "perspective"],
])(
  "writes the new %s mode to the address during an instant switch",
  (mode, switchView, previous) => {
    const app = Object.create(BlueMapApp.prototype);
    app.appState = { controls: { state: previous } };
    app.mapControls = { reset: vi.fn() };
    app.freeFlightControls = {};
    app.mapViewer = {
      map: {
        data: { id: "world", flatView: true, perspectiveView: true, freeFlightView: true },
        terrainHeightAt: () => 20,
      },
      controlsManager: {
        position: { x: 2, y: 40, z: 3 },
        distance: 100,
        rotation: 0,
        angle: 0,
        tilt: 0,
        ortho: 0,
      },
    };
    const addresses = [];
    app.updatePageAddress = () => addresses.push(app.getViewHash());

    app[switchView](0);

    expect(addresses).toEqual([app.getViewHash()]);
    expect(addresses[0].split(":").at(-1)).toBe(mode);
  },
);
