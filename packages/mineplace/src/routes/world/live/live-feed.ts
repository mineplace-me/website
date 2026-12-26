import type { RequestHandler } from '@qwik.dev/router';

type Feed = 'players' | 'markers';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPlayer(value: unknown) {
  return (
    isRecord(value) &&
    typeof value.uuid === 'string' &&
    value.uuid.trim() !== ''
  );
}

function isMarkerSet(value: unknown) {
  return (
    isRecord(value) &&
    (value.markers === undefined || isRecord(value.markers)) &&
    (value.markerSets === undefined || isRecord(value.markerSets))
  );
}

export function liveFeed(feed: Feed, ttl: number): RequestHandler {
  let snapshot: { data: unknown; updated: number } | undefined;
  let pending: Promise<void> | undefined;

  async function refresh() {
    const response = await fetch(
      `https://r2.mineplace.me/world/live/${feed}.json`,
      {
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!response.ok) throw new Error(`Upstream returned ${response.status}`);

    const data: unknown = await response.json();
    if (
      !isRecord(data) ||
      (feed === 'players'
        ? !Array.isArray(data.players) || !data.players.every(isPlayer)
        : !Object.values(data).every(isMarkerSet))
    ) {
      throw new Error('Invalid live map data');
    }
    snapshot = { data, updated: Date.now() };
  }

  return async ({ headers, json }) => {
    headers.set('Cache-Control', 'no-store');
    if (!snapshot || Date.now() - snapshot.updated >= ttl) {
      pending ??= refresh()
        .catch((error: unknown) => {
          console.error(`Failed to refresh live ${feed}`, error);
        })
        .finally(() => {
          pending = undefined;
        });
      await pending;
    }

    // Briefly tolerate an outage without showing stale positions indefinitely.
    if (!snapshot || Date.now() - snapshot.updated > 30_000) {
      return json(502, { error: 'Live map data unavailable' });
    }
    return json(200, snapshot.data);
  };
}
