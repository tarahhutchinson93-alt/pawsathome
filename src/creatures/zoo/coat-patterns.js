/** Coat patterns worked out from a point on the body. */
import { clamp } from '../../core/helpers.js';

const fraction = (x) => x - Math.floor(x);
const cellJitter = (x, y, z, axis) =>
  fraction(Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + axis * 19.3) * 4375.5);

/** 0 along the seams between irregular patches, rising to 1 inside them, like a giraffe's coat. */
export function patchCoat(point, patchSize, seamWidth) {
  const x = point.x / patchSize;
  const y = point.y / patchSize;
  const z = point.z / patchSize;
  let nearest = Infinity;
  let second = Infinity;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        const cx = Math.floor(x) + dx;
        const cy = Math.floor(y) + dy;
        const cz = Math.floor(z) + dz;
        const distance = Math.hypot(
          cx + cellJitter(cx, cy, cz, 0) - x,
          cy + cellJitter(cx, cy, cz, 1) - y,
          cz + cellJitter(cx, cy, cz, 2) - z,
        );
        if (distance < nearest) {
          second = nearest;
          nearest = distance;
        } else if (distance < second) second = distance;
      }
    }
  }
  return clamp((second - nearest) / seamWidth, 0, 1);
}
