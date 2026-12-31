import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

const hooks = vi.hoisted(() => ({
  language: vi.fn(),
  mount: vi.fn(),
  unmount: vi.fn(),
  load: vi.fn(),
  ready: vi.fn(),
}));

vi.mock("../src/App.vue", () => ({ default: {} }));
vi.mock("../src/js/BlueMap", () => ({}));
vi.mock("../src/i18n", () => ({ loadLanguageSettings: hooks.language, i18nModule: {} }));
vi.mock("vue", () => ({
  createApp: () => ({
    config: { globalProperties: {} },
    use: vi.fn(),
    mount: hooks.mount,
    unmount: hooks.unmount,
  }),
}));
vi.mock("../src/js/BlueMapApp", () => ({
  BlueMapApp: class {
    load = hooks.load;
    dispose = vi.fn();
  },
}));

let module;
let controller;
let root;
beforeEach(async () => {
  vi.resetAllMocks();
  root = { innerHTML: "" };
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", { getElementById: () => root, documentElement: { lang: "fr" } });
  window.addEventListener("bluemap:ready", hooks.ready);
  hooks.mount.mockReturnValue({ $nextTick: vi.fn() });
  controller = new AbortController();
  module = (await import("../src/main")).default;
});

afterEach(() => {
  controller.abort();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("unmounts Vue, releases the viewer and removes the active bridge exactly once", async () => {
  const dispose = await module.load({}, { signal: controller.signal });
  const map = window.bluemap;
  expect(hooks.ready).toHaveBeenCalledOnce();
  expect(window.bluemapSetFlat).toBe(window.BlueMapBridge.setFlatView);
  document.documentElement.lang = "en";
  controller.abort();
  expect(document.documentElement.lang).toBe("fr");
  expect(window.bluemapSetFlat).toBeUndefined();
  expect(hooks.unmount).toHaveBeenCalledOnce();
  expect(window.BlueMapBridge).toBeUndefined();
  expect(window.bluemap).toBeUndefined();
  dispose();
  expect(map.dispose).toHaveBeenCalledOnce();
  expect(hooks.unmount).toHaveBeenCalledOnce();
});

it("can leave before language settings load without mounting Vue or starting the map", async () => {
  const language = Promise.withResolvers();
  hooks.language.mockReturnValueOnce(language.promise);
  const loading = module.load({}, { signal: controller.signal });
  const map = window.bluemap;
  controller.abort();
  language.resolve();
  await loading;
  expect(hooks.mount).not.toHaveBeenCalled();
  expect(hooks.load).not.toHaveBeenCalled();
  expect(hooks.ready).not.toHaveBeenCalled();
  expect(map.dispose).toHaveBeenCalledOnce();
});

it.each(["resolve", "reject"])("ignores a late %s from a replaced viewer", async (settle) => {
  const pending = Promise.withResolvers();
  const started = Promise.withResolvers();
  hooks.load.mockImplementationOnce(() => {
    started.resolve();
    return pending.promise;
  });
  const old = new AbortController();
  const loading = module.load({}, { signal: old.signal });
  const first = window.bluemap;
  await started.promise;
  await module.load({}, { signal: controller.signal });
  const current = window.bluemap;
  const bridge = window.BlueMapBridge;
  expect(first.dispose).toHaveBeenCalledOnce();
  old.abort();
  pending[settle](new Error("old request"));
  await loading;
  expect(hooks.ready).toHaveBeenCalledOnce();
  expect(window.bluemap).toBe(current);
  expect(window.BlueMapBridge).toBe(bridge);
  expect(current.dispose).not.toHaveBeenCalled();
  expect(root.innerHTML).toBe("");
});

it("cleans up a failed initialization before showing the error", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  hooks.load.mockRejectedValueOnce(new Error("map unavailable"));
  const loading = module.load({}, { signal: controller.signal });
  const map = window.bluemap;
  await loading;
  expect(map.dispose).toHaveBeenCalledOnce();
  expect(hooks.unmount).toHaveBeenCalledOnce();
  expect(window.BlueMapBridge).toBeUndefined();
  expect(hooks.ready).not.toHaveBeenCalled();
  expect(root.innerHTML).toContain("Failed to load");
});

it("ignores an already cancelled request without replacing a working map", async () => {
  await module.load({}, { signal: controller.signal });
  const current = window.bluemap;
  await module.load({}, { signal: AbortSignal.abort() });
  expect(window.bluemap).toBe(current);
  expect(hooks.ready).toHaveBeenCalledOnce();
});
