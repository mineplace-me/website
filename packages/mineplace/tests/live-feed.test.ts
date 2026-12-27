import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { liveFeed } from '../src/routes/world/live/live-feed';

const fetchFeed = vi.fn<typeof fetch>();
const players = { players: [{ uuid: 'a' }] };

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetchFeed.mockReset());
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function get(handler: ReturnType<typeof liveFeed>) {
  const headers = new Headers();
  const json = vi.fn<(status: number, data: unknown) => void>();
  await handler({ headers, json } as unknown as Parameters<typeof handler>[0]);
  expect(headers.get('Cache-Control')).toBe('no-store');
  return json.mock.calls[0];
}

it('shares pending requests, then expires each feed independently', async () => {
  const playerFeed = liveFeed('players', 1000);
  const markerFeed = liveFeed('markers', 5000);
  const markers = { spawn: { markers: {} } };
  fetchFeed
    .mockResolvedValueOnce(Response.json(players))
    .mockResolvedValueOnce(Response.json(markers))
    .mockResolvedValueOnce(Response.json({ players: [] }))
    .mockResolvedValueOnce(Response.json({}));

  expect(
    await Promise.all([get(playerFeed), get(playerFeed), get(markerFeed)])
  ).toEqual([
    [200, players],
    [200, players],
    [200, markers],
  ]);
  expect(fetchFeed).toHaveBeenCalledTimes(2);

  vi.advanceTimersByTime(1000);
  expect(await get(playerFeed)).toEqual([200, { players: [] }]);
  expect(await get(markerFeed)).toEqual([200, markers]);
  vi.advanceTimersByTime(4000);
  expect(await get(markerFeed)).toEqual([200, {}]);
  expect(fetchFeed).toHaveBeenCalledTimes(4);
});

it('rejects upstream errors and invalid payloads without poisoning retries', async () => {
  const handler = liveFeed('players', 1000);
  fetchFeed
    .mockResolvedValueOnce(Response.json(players, { status: 503 }))
    .mockResolvedValueOnce(new Response('not JSON'))
    .mockResolvedValueOnce(Response.json({ players: null }))
    .mockResolvedValueOnce(Response.json(players));

  for (let i = 0; i < 3; i++) expect((await get(handler))[0]).toBe(502);
  expect(await get(handler)).toEqual([200, players]);
});

it('limits how long a failed refresh can serve the previous snapshot', async () => {
  const handler = liveFeed('markers', 5000);
  fetchFeed
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({ error: 'unavailable' }))
    .mockRejectedValueOnce(new Error('timeout'));

  expect(await get(handler)).toEqual([200, {}]);
  vi.advanceTimersByTime(5000);
  expect(await get(handler)).toEqual([200, {}]);
  vi.advanceTimersByTime(26000);
  expect((await get(handler))[0]).toBe(502);
});

it('keeps the last good feed when individual records are malformed', async () => {
  const playerFeed = liveFeed('players', 1000);
  const markerFeed = liveFeed('markers', 5000);
  const markers = { spawn: { markers: {} } };
  fetchFeed
    .mockResolvedValueOnce(Response.json(players))
    .mockResolvedValueOnce(Response.json(markers))
    .mockResolvedValueOnce(Response.json({ players: [null] }))
    .mockResolvedValueOnce(Response.json({ players: [{}] }))
    .mockResolvedValueOnce(Response.json({ spawn: { markers: null } }))
    .mockResolvedValueOnce(Response.json({ players: [] }));

  await get(playerFeed);
  await get(markerFeed);
  vi.advanceTimersByTime(5000);
  expect(await get(playerFeed)).toEqual([200, players]);
  expect(await get(playerFeed)).toEqual([200, players]);
  expect(await get(markerFeed)).toEqual([200, markers]);
  expect(await get(playerFeed)).toEqual([200, { players: [] }]);
});
