import { afterEach, expect, it, vi } from "vite-plus/test";
import { getLocalStorage, setLocalStorage } from "../src/js/Utils";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps settings usable when the browser denies storage access", () => {
  const blocked = () => {
    throw new DOMException("Storage blocked", "SecurityError");
  };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
  expect(getLocalStorage("bluemap-lang")).toBeUndefined();
  expect(() => setLocalStorage("bluemap-lang", "en")).not.toThrow();
});

it("handles quota errors and retries once storage is available", () => {
  const setItem = vi.fn().mockImplementationOnce(() => {
    throw new DOMException("Full", "QuotaExceededError");
  });
  vi.stubGlobal("localStorage", { setItem });
  expect(setLocalStorage("visible", false)).toBe(false);
  expect(setLocalStorage("visible", false)).toBe(true);
  expect(setItem).toHaveBeenLastCalledWith("visible", "false");
});

it("still reads missing, JSON and legacy string values", () => {
  const getItem = vi
    .fn()
    .mockReturnValueOnce(null)
    .mockReturnValueOnce("false")
    .mockReturnValueOnce("en");
  vi.stubGlobal("localStorage", { getItem });
  expect(getLocalStorage("missing")).toBeUndefined();
  expect(getLocalStorage("visible")).toBe(false);
  expect(getLocalStorage("lang")).toBe("en");
});
