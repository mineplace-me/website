export async function copyMapLink() {
  const hash = window.BlueMapBridge?.getViewHash?.();
  if (!hash) return { status: 'unavailable' } as const;

  // Build from the current camera, excluding any action or campaign parameters.
  const { origin, pathname } = window.location;
  const link = origin + pathname + hash;
  try {
    await navigator.clipboard.writeText(link);
    return { status: 'copied' } as const;
  } catch {
    return { status: 'manual', link } as const;
  }
}
