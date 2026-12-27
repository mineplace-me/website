import { z } from '@qwik.dev/router';

// Only send the fields displayed by the public leaderboard to the browser.
const leaderboard = z.object({
  success: z.literal(true),
  data: z.object({
    totalPlayers: z.number().int().nonnegative(),
    leaderboard: z.array(
      z.object({
        uuid: z.string().min(1),
        username: z.string().min(1),
        rank: z.number().int(),
        totalActions: z.number(),
      })
    ),
  }),
});

export async function fetchLeaderboard(apiKey?: string) {
  try {
    const response = await fetch('https://api.mineplace.me/api/leaderboard', {
      headers: apiKey ? { 'X-API-Key': apiKey } : {},
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Leaderboard HTTP ${response.status}`);
    const result = leaderboard.safeParse(await response.json());
    if (!result.success) throw new Error('Invalid leaderboard response');
    return result.data;
  } catch (error) {
    console.error('Failed to fetch leaderboard data:', error);
    return {
      success: false as const,
      data: { leaderboard: [], totalPlayers: 0 },
    };
  }
}

export type LeaderboardResponse = Awaited<ReturnType<typeof fetchLeaderboard>>;
