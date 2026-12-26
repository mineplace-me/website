// Qwik emits hashed chunks under /build and hashed styles and graphs under
// /assets. The latter directory also contains unversioned public files.
const versionedAsset =
  /^\/(?:build\/q-[\w-]+\.js|assets\/[\w-]{8}-(?:style\.css|bundle-graph\.json))$/;

export function staticCacheControl(pathname: string) {
  return versionedAsset.test(pathname)
    ? 'public, max-age=31536000, immutable'
    : 'no-cache';
}
