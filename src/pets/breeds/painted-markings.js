/**
 * Hand-painted markings each dab is seven whole numbers: shape, x, y, z, size, color, 0. Kept in a body space that grows with the pet
 */
import { clamp, lerp, noise, smoothstep } from '../../core/helpers.js';

export const NUMBERS_PER_DAB = 7;
export const MAX_DABS = 170;

export const markingPoint = (M, p, hw, o) => {
  const a = M.hs;
  const h = clamp(hw, 0, 1);
  o.x = lerp((p.x / M.Rb) * 0.165, ((p.x - M.hc[0]) / a) * 0.2, h);
  o.y = lerp((p.y / M.H) * 0.42, ((p.y - M.hc[1]) / a) * 0.2 + 0.76, h);
  o.z = lerp((p.z / M.L) * 0.52, ((p.z - M.hc[2]) / a) * 0.2 + 0.46, h);
  return o;
};

export const heartDistance = (u, v) => {
  u = Math.abs(u);
  v = v * 1.05 + 0.12;
  return v - Math.sqrt(Math.max(0, u)) * 0.62 > 0
    ? Math.hypot(u, v - Math.sqrt(u) * 0.62)
    : Math.hypot(u * 0.92, (v - Math.sqrt(u) * 0.62) * 1);
};

export const starDistance = (u, v) => {
  const a = Math.atan2(u, v);
  return Math.hypot(u, v) / (0.68 + 0.32 * Math.cos(a * 5));
};

export function dabAmount(D, i, m) {
  const s = D[i];
  const r = D[i + 4] / 1000;
  const x = (m.x - D[i + 1] / 1000) / r;
  const y = (m.y - D[i + 2] / 1000) / r;
  const z = (m.z - D[i + 3] / 1000) / r;
  if (x * x + y * y + z * z > 2.6) {
    return 0;
  }
  if (s === 0) {
    return 1 - smoothstep(0.78, 1.08, Math.sqrt(x * x + y * y + z * z));
  }
  if (s === 7) {
    return (
      1 -
      smoothstep(
        0.7,
        1,
        Math.sqrt(x * x + y * y + z * z) * (1 + 0.42 * noise(m.x * 34 + i, m.y * 31, m.z * 33)),
      )
    );
  }
  const k = (s - 1) % 3;
  const u = k === 0 ? z : x;
  const v = k === 1 ? -z : y;
  return 1 - smoothstep(0.8, 1, s < 4 ? heartDistance(u, v) : starDistance(u, v));
}
