/** @jsxImportSource @qwik.dev/core */
import { $, component$, useSignal, useStore } from '@qwik.dev/core';
import { renderToString } from '@qwik.dev/core/server';
import { expect, it, vi } from 'vite-plus/test';
import Square from 'lucide-icons-qwik/icons/Square';
import { MapOverlay } from '../src/components/MapOverlay';
import { usePlayerSearch } from '../src/player-search';
import type { MapStore } from '../src/types';

vi.hoisted(() => {
  vi.stubGlobal('qRuntimeQrl', true);
  vi.stubGlobal('__QWIK_MANIFEST__', { mapping: {} });
});

const Fixture = component$(({ extended }: { extended: boolean }) => {
  const mapStore = useStore<MapStore>({
    loadState: 'ready',
    capabilities: { players: extended, link: extended, position: extended },
    zoom: 1,
    viewMode: 'flat',
    position: { x: 1, y: 65, z: -2 },
    settings: {},
    sidebar: 'player',
    players: [],
  });
  const closed = useSignal(true);
  const playerSearch = usePlayerSearch(mapStore);
  const sidebarOpen = useSignal(extended);
  const flat = { name: 'Flat View', description: 'Overhead', icon: Square };
  return (
    <MapOverlay
      closed={closed}
      playerSearch={playerSearch}
      sidebarOpen={sidebarOpen}
      mapStore={mapStore}
      leaderboard={{ value: undefined }}
      setPosition={$(() => {})}
      setViewMode={$(() => {})}
      viewModeOptions={{ flat }}
      CurrentViewMode={flat}
      refreshLeaderboard$={$(() => Promise.resolve())}
    />
  );
});

async function render(extended: boolean) {
  const { html } = await renderToString(<Fixture extended={extended} />, {
    containerTagName: 'div',
    symbolMapper: (name) => [name, 'test.js'],
    snapshot: false,
  });
  const button = (label: string) =>
    html.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0];
  const axis = (id: string) =>
    html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))?.[0];
  const sidebar = html.match(/<div[^>]*role="region"[^>]*>/)?.[0];
  return { button, axis, sidebar };
}

it('keeps read-only viewers usable without advertising unavailable actions', async () => {
  const { button, axis, sidebar } = await render(false);
  expect(button('Online players')).toContain('disabled');
  expect(button('Copy link to this map view')).toContain('disabled');
  expect(button('Refresh map')).not.toContain('disabled');
  expect(button('Map view, Flat View')).toContain('aria-haspopup="listbox"');
  expect(axis('x')).toMatch(/readonly/i);
  expect(axis('z')).toMatch(/readonly/i);
  expect(sidebar).toContain(' inert');
});

it('exposes one keyboard-scrollable panel connected to each sidebar button', async () => {
  const { button, axis, sidebar } = await render(true);
  expect(button('Online players')).toContain('aria-expanded="true"');
  expect(button('Copy link to this map view')).not.toContain('disabled');
  expect(axis('x')).not.toMatch(/readonly/i);
  expect(axis('y')).toMatch(/readonly/i);
  expect(sidebar).not.toContain(' inert');
  expect(sidebar).toMatch(/tabindex="0"/i);
  const id = sidebar?.match(/ id="([^"]+)"/)?.[1];
  expect(id).toBeTruthy();
  for (const label of ['Online players', 'Leaderboard', 'Map settings']) {
    expect(button(label)).toContain(`aria-controls="${id}"`);
  }
});
