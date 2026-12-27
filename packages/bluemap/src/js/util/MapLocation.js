// MapViewer assigns its map before loading finishes. Serialize switches per app
// and let only the most recent valid location apply its camera.
const pendingWorlds = new WeakMap();

async function selectWorld(app, world, map) {
  const previous = pendingWorlds.get(app) ?? Promise.resolve();
  const selection = previous
    .then(async () => {
      if (pendingWorlds.get(app) !== selection) return false;
      if (app.mapViewer.map !== map) await app.switchMap(world);
      return app.mapViewer.map === map;
    })
    .catch(() => false);

  pendingWorlds.set(app, selection);
  const ready = await selection;
  if (pendingWorlds.get(app) !== selection) return false;
  pendingWorlds.delete(app);
  return ready;
}

/**
 * Apply a world or a full BlueMap view from the URL or startLocation.
 * Validate the entire view before switching worlds or changing camera controls.
 */
export async function loadMapLocation(app, hash) {
  const [world, ...fields] = hash.split(":");
  const map = app.mapsMap.get(world);
  if (!map) return false;

  if (!fields.length) return selectWorld(app, world, map);
  const mode = fields.pop();
  if (fields.length !== 8 || !map.hasView(mode)) return false;

  const values = fields.map((field) => (field.trim() ? Number(field) : NaN));
  if (!values.every((v) => Number.isFinite(v) && Math.abs(v) <= Number.MAX_SAFE_INTEGER))
    return false;

  const [x, y, z, distance, rotation, angle, tilt, ortho] = values;
  if (distance < 0 || ortho < 0 || ortho > 1) return false;

  if (!(await selectWorld(app, world, map))) return false;

  const controls = app.mapViewer.controlsManager;
  switch (mode) {
    case "flat":
      app.setFlatView(0);
      break;
    case "free":
      app.setFreeFlight(0, y);
      break;
    default:
      app.setPerspectiveView(0);
  }

  controls.position.set(x, y, z);
  controls.distance = distance;
  // Keep the controls manager's per-frame angle wrapping bounded.
  controls.rotation = rotation % (2 * Math.PI);
  controls.angle = angle;
  controls.tilt = tilt;
  controls.ortho = ortho;

  app.updatePageAddress();
  app.mapViewer.updateLoadedMapArea();
  return true;
}
