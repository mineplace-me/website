import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { Cache } from "three";
import { RevalidatingFileLoader } from "../src/js/util/RevalidatingFileLoader";

const url = "https://example.test/world/tiles/0/tile";
const fetchTile = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchTile.mockReset());
  vi.stubGlobal("ProgressEvent", Event);
});

afterEach(() => {
  Cache.enabled = false;
  Cache.clear();
  vi.unstubAllGlobals();
});

it("forces revalidation only once per refresh, even with Three.js caching disabled", async () => {
  const urls = new Set();
  const loader = new RevalidatingFileLoader().setRevalidatedUrls(urls);
  const modes = [];
  fetchTile.mockImplementation((request) => {
    modes.push(request.cache);
    return Promise.resolve(new Response("tile"));
  });
  await loader.loadAsync(url);
  await loader.loadAsync(url);
  loader.setRevalidatedUrls(new Set());
  await loader.loadAsync(url);
  expect(modes).toEqual(["no-cache", "default", "no-cache"]);
});

it("does not mark a failed response or invalid JSON as fresh", async () => {
  const urls = new Set();
  const loader = new RevalidatingFileLoader().setRevalidatedUrls(urls).setResponseType("json");
  fetchTile
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(new Response("invalid JSON"))
    .mockResolvedValueOnce(Response.json({ ok: true }));
  await expect(loader.loadAsync(url)).rejects.toThrow();
  await expect(loader.loadAsync(url)).rejects.toThrow();
  expect(urls.has(url)).toBe(false);
  expect(await loader.loadAsync(url)).toEqual({ ok: true });
  expect(urls.has(url)).toBe(true);
});

it("coalesces duplicates and prevents a late response from replacing newer cached data", async () => {
  Cache.enabled = true;
  const first = Promise.withResolvers();
  fetchTile.mockReturnValueOnce(first.promise).mockResolvedValueOnce(new Response("fresh"));
  const loader = new RevalidatingFileLoader().setRevalidatedUrls(new Set());
  const old = loader.loadAsync(url);
  loader.setRevalidatedUrls(new Set());
  const fresh = await Promise.all([loader.loadAsync(url), loader.loadAsync(url)]);
  expect(fresh).toEqual(["fresh", "fresh"]);
  first.resolve(new Response("old"));
  expect(await old).toBe("old");
  expect(await loader.loadAsync(url)).toBe("fresh");
  expect(fetchTile).toHaveBeenCalledTimes(2);
});
