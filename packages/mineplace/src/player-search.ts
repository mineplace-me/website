import { useComputed$, useSignal } from '@qwik.dev/core';
import type { MapStore } from './types';

export function filterPlayers(players: MapStore['players'], query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return players;
  return players.filter(
    (player) =>
      typeof player?.name === 'string' &&
      player.name.toLowerCase().includes(term)
  );
}

export function usePlayerSearch(mapStore: MapStore) {
  const query = useSignal('');
  const results = useComputed$(() =>
    filterPlayers(mapStore.players, query.value)
  );
  const message = useComputed$(() => {
    const total = mapStore.players.length;
    if (!total) return 'No players to display.';
    if (!query.value.trim()) return '';
    const count = results.value.length;
    return count ? `Showing ${count} of ${total}` : 'No matching players.';
  });
  return { query, results, message };
}
