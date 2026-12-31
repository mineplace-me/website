import { afterEach, expect, it, vi } from "vite-plus/test";
import { loadLanguageSettings } from "../src/i18n";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("cancels pending language work without changing the next page's language", async () => {
  const controller = new AbortController();
  const pending = Promise.withResolvers();
  const started = Promise.withResolvers();
  const setAttribute = vi.fn();
  vi.stubGlobal("document", { querySelector: () => ({ setAttribute }) });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response('default: "fr"'))
    .mockImplementationOnce(() => {
      started.resolve();
      return pending.promise;
    });
  vi.stubGlobal("fetch", fetch);
  const loading = loadLanguageSettings(controller.signal);
  await started.promise;
  controller.abort();
  pending.resolve(new Response("message: test"));
  await loading;
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenLastCalledWith("./lang/en.conf", { signal: controller.signal });
  expect(setAttribute).not.toHaveBeenCalled();
});
