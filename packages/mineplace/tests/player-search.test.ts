import { expect, it } from 'vite-plus/test';
import { filterPlayers } from '../src/player-search';

const players = ['Pixel_2', 'Stone', '.pixelArt', 'PIXeL'].map(
  (name, index) => ({
    name,
    uuid: String(index),
    position: { x: index, y: 64, z: 1 },
    rotation: { pitch: 0, yaw: 0, roll: 0 },
  })
);

it('matches partial names regardless of case and preserves player data and order', () => {
  const result = filterPlayers(players, '  XeL  ');
  expect(result).toEqual([players[0], players[2], players[3]]);
  expect(result[0]).toBe(players[0]);
  expect(players).toHaveLength(4);
});

it('returns the unfiltered list for empty or whitespace-only searches', () => {
  expect(filterPlayers(players, '')).toBe(players);
  expect(filterPlayers(players, '  ')).toBe(players);
});

it('treats punctuation literally and handles missing matches and empty lists', () => {
  expect(filterPlayers(players, '.')).toEqual([players[2]]);
  expect(filterPlayers(players, '.*')).toEqual([]);
  expect(filterPlayers([], 'pixel')).toEqual([]);
});

it('keeps searching when the live feed omits a player name', () => {
  const unnamed = { ...players[0] };
  Reflect.deleteProperty(unnamed, 'name');
  expect(filterPlayers([unnamed, players[1]], 'stone')).toEqual([players[1]]);
});
