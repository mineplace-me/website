import { afterEach, expect, it, vi } from 'vite-plus/test';
import { fetchLeaderboard } from '../src/leaderboard';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('requests fresh rankings and returns only the public fields', async () => {
  const entry = { rank: 1, uuid: 'player', username: 'Alex', totalActions: 24 };
  const request = vi.fn().mockResolvedValue(
    Response.json({
      success: true,
      data: {
        leaderboard: [{ ...entry, lastLogin: 'yesterday' }],
        totalPlayers: 8,
      },
    })
  );
  vi.stubGlobal('fetch', request);
  expect(await fetchLeaderboard('test-key')).toEqual({
    success: true,
    data: { leaderboard: [entry], totalPlayers: 8 },
  });
  expect(request).toHaveBeenCalledWith(
    'https://api.mineplace.me/api/leaderboard',
    {
      headers: { 'X-API-Key': 'test-key' },
      signal: expect.any(AbortSignal),
    }
  );
});

it('distinguishes an empty leaderboard from unavailable data', async () => {
  const empty = { success: true, data: { leaderboard: [], totalPlayers: 0 } };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(empty)));
  expect(await fetchLeaderboard()).toEqual(empty);
});

it('recovers from unavailable, malformed and incomplete responses', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const request = vi
    .fn()
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValueOnce(new Response('', { status: 502 }))
    .mockResolvedValueOnce(new Response('not JSON'))
    .mockResolvedValueOnce(
      Response.json({ success: true, data: { totalPlayers: 2 } })
    );
  vi.stubGlobal('fetch', request);
  for (let i = 0; i < 4; i++) {
    expect(await fetchLeaderboard()).toEqual({
      success: false,
      data: { leaderboard: [], totalPlayers: 0 },
    });
  }
});
