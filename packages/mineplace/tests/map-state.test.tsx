/** @jsxImportSource @qwik.dev/core */
import { component$, useContextProvider, useStore } from '@qwik.dev/core';
import { renderToString } from '@qwik.dev/core/server';
import { expect, it, vi } from 'vite-plus/test';
import type { MapStore } from '../src/types';
import { Bluemap, MapStoreContext } from '../src/components/Bluemap';

// Render the map shell without loading a router, a WebGL context or remote tiles.
vi.hoisted(() => {
  vi.stubGlobal('qRuntimeQrl', true);
  vi.stubGlobal('__QWIK_MANIFEST__', { mapping: {} });
});
vi.mock('bluemap', () => ({}));

const Fixture = component$(({ state }: { state: MapStore['loadState'] }) => {
  useContextProvider(
    MapStoreContext,
    useStore<MapStore>({
      loadState: state,
      zoom: 1,
      viewMode: 'flat',
      position: { x: 0, y: 0, z: 0 },
      settings: {},
      sidebar: null,
      players: [],
    })
  );
  return <Bluemap />;
});

async function render(state: MapStore['loadState']) {
  const { html } = await renderToString(<Fixture state={state} />, {
    containerTagName: 'div',
    symbolMapper: (name) => [name, 'test.js'],
    snapshot: false,
  });
  const region = html.match(/<div[^>]+id="map-container"[^>]*>/)?.[0];
  return { region, html };
}

it.each([
  ['loading', 'Loading map…'],
  ['refreshing', 'Refreshing map…'],
] as const)(
  'announces %s and keeps the map out of the tab order',
  async (state, text) => {
    const { html, region } = await render(state);
    expect(region).toContain(' inert');
    expect(region).toContain('aria-busy="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain(text);
    expect(html).not.toContain('Retry map');
  }
);

it('offers a retry outside the inert region when the viewer failed', async () => {
  const { html, region } = await render('error');
  expect(region).toContain(' inert');
  expect(html).toContain('role="alert"');
  expect(html).toContain('Map unavailable');
  expect(html).toMatch(/<button[^>]*type="button"[^>]*>Retry map<\/button>/);
});

it('puts the map back into the tab order after recovery', async () => {
  const { html, region } = await render('ready');
  expect(region).not.toContain(' inert');
  expect(region).toMatch(/tabindex="0"/i);
  expect(html).not.toContain('Retry map');
  expect(html).not.toContain('role="status"');
});
