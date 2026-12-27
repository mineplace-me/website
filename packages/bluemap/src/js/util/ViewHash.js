import { round } from "../Utils";

// Keep the address bar and explicitly shared links in BlueMap's ten-field format.
export function getViewHash(viewer, mode) {
  if (!viewer.map) return null;
  const { position, distance, rotation, angle, tilt, ortho } = viewer.controlsManager;
  return (
    "#" +
    [
      viewer.map.data.id,
      round(position.x, 0),
      round(position.y, 0),
      round(position.z, 0),
      round(distance, 0),
      round(rotation, 2),
      round(angle, 2),
      round(tilt, 2),
      round(ortho, 0),
      mode,
    ].join(":")
  );
}
