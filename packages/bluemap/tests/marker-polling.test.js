import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { MarkerManager } from "../src/js/markers/MarkerManager";

vi.mock("../src/js/markers/MarkerSet", () => ({}));
vi.mock("../src/js/util/Utils", () => ({ alert: vi.fn() }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function startPolling() {
  const root = { clear: vi.fn() };
  const manager = new MarkerManager(root, "markers.json");
  const pending = Promise.withResolvers();
  manager.loadMarkerFile = vi.fn().mockReturnValueOnce(pending.promise).mockResolvedValue({});
  manager.updateFromData = vi.fn().mockReturnValue(true);
  manager.setAutoUpdateInterval(1000);
  vi.advanceTimersByTime(1000);
  expect(manager.loadMarkerFile).toHaveBeenCalledOnce();
  return { manager, root, pending };
}

it.each(["resolve", "reject"])("ignores late %s after the map is disposed", async (settle) => {
  const { manager, root, pending } = startPolling();
  manager.dispose();
  expect(root.clear).toHaveBeenCalledOnce();
  pending[settle]({});
  await vi.advanceTimersByTimeAsync(30000);
  expect(root.clear).toHaveBeenCalledOnce();
  expect(manager.updateFromData).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it("does not restart polling when disabled during a request", async () => {
  const { manager, pending } = startPolling();
  manager.setAutoUpdateInterval(0);
  pending.resolve({});
  await vi.advanceTimersByTimeAsync(5000);
  expect(manager.loadMarkerFile).toHaveBeenCalledOnce();
});

it("retains only the new schedule when the interval changes", async () => {
  const { manager, pending } = startPolling();
  manager.setAutoUpdateInterval(5000);
  pending.resolve({});
  await vi.advanceTimersByTimeAsync(4999);
  expect(manager.loadMarkerFile).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(1);
  expect(manager.loadMarkerFile).toHaveBeenCalledTimes(2);
  expect(vi.getTimerCount()).toBe(1);
});

it.each(["resolve", "reject"])("protects a newer result from a late %s", async (settle) => {
  const { manager, root, pending } = startPolling();
  await manager.update();
  pending[settle]({ old: true });
  await vi.advanceTimersByTimeAsync(0);
  expect(manager.updateFromData).toHaveBeenCalledExactlyOnceWith({});
  expect(root.clear).not.toHaveBeenCalled();
});

it("backs off for 15 seconds after a failed refresh and then resumes", async () => {
  const { manager, pending } = startPolling();
  pending.reject(new Error("offline"));
  await vi.advanceTimersByTimeAsync(14999);
  expect(manager.loadMarkerFile).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(1001);
  expect(manager.loadMarkerFile).toHaveBeenCalledTimes(3);
});
