import { expect, it } from 'vite-plus/test';
import { staticCacheControl } from '../src/static-cache';

it.each([
  '/',
  '/index.html',
  '/settings.json',
  '/q-manifest.json',
  '/world/live/markers.json',
  '/assets/logo.png',
  '/assets/style.css',
  '/branding/icon.svg',
  '/build/manifest.json',
])('revalidates unversioned files at %s between releases', (pathname) => {
  expect(staticCacheControl(pathname)).toBe('no-cache');
});

it.each([
  '/build/q-8W-7c8ia.js',
  '/assets/Bt2aKHf7-bundle-graph.json',
  '/assets/DdFXa3Le-style.css',
])('keeps immutable caching for %s', (pathname) => {
  expect(staticCacheControl(pathname)).toBe(
    'public, max-age=31536000, immutable'
  );
});
