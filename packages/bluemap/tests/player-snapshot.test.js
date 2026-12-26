import { expect, it, vi } from "vite-plus/test";
import { PlayerMarkerManager } from "../src/js/markers/PlayerMarkerManager";
import { dispatchEvent } from "../src/js/util/Utils";

vi.mock("../src/js/markers/PlayerMarkerSet", () => ({}));
vi.mock("../src/js/markers/MarkerSet", () => ({}));
vi.mock("../src/js/util/Utils", () => ({ dispatchEvent: vi.fn(), alert: vi.fn() }));

const alex = { uuid: "a", name: "Alex", position: { x: 0, y: 60, z: -4 } };

function createManager() {
  const manager = new PlayerMarkerManager({}, "players.json", "/heads", new EventTarget());
  const set = { updateFromPlayerData: ({ players }) => Array.isArray(players), clear: vi.fn() };
  manager.getPlayerMarkerSet = () => set;
  return manager;
}

it("exposes the latest local positions without a second request", () => {
  const manager = createManager();
  expect(manager.getPlayers()).toEqual([]);
  manager.updateFromData({
    players: [alex, { ...alex, foreign: true }, null, { ...alex, position: {} }],
  });
  expect(manager.getPlayers()).toEqual([alex]);
  expect(dispatchEvent).toHaveBeenCalledWith(manager.events, "bluemapPlayersUpdated");

  const moved = { ...alex, position: { ...alex.position, x: 30 } };
  manager.updateFromData({ players: [moved] });
  expect(manager.getPlayers()).toEqual([moved]);
  manager.updateFromData({ players: [] });
  expect(manager.getPlayers()).toEqual([]);
});

it("drops old positions on invalid updates and disposal", () => {
  const manager = createManager();
  manager.updateFromData({ players: [alex] });
  expect(manager.updateFromData({})).toBe(false);
  expect(manager.getPlayers()).toEqual([]);
  manager.updateFromData({ players: [alex] });
  manager.dispose();
  expect(manager.getPlayers()).toEqual([]);
});
