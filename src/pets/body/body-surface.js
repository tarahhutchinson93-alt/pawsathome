import { clamp, lerp, vec3 } from '../../core/helpers.js';

/** Blends all parts into one smooth distance field sampled on a grid. */
export function measureField(body) {
  // field
  const K = 0.026;
  body.partDistances = new Float32Array(body.parts.length);
  const dist = (p, x, y, z) => {
    if (p.e) {
      const a = (x - p.c[0]) / p.r[0];
      const bb = (y - p.c[1]) / p.r[1];
      const c = (z - p.c[2]) / p.r[2];
      const k0 = Math.hypot(a, bb, c);
      const k1 = Math.hypot(a / p.r[0], bb / p.r[1], c / p.r[2]);
      return k1 < 1e-6 ? -Math.min(...p.r) : (k0 * (k0 - 1)) / k1;
    }
    let px = x - p.a[0];
    let py = y - p.a[1];
    let pz = z - p.a[2];
    if (p.fl) {
      const n = p.fl[0];
      const sx = Math.sign(p.a[0]) || 1;
      const d = (px * n[0] * sx + py * n[1] + pz * n[2]) * (p.fl[1] - 1);
      px += n[0] * sx * d;
      py += n[1] * d;
      pz += n[2] * d;
    }
    const bx = p.b[0] - p.a[0];
    const by = p.b[1] - p.a[1];
    const bz = p.b[2] - p.a[2];
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
    return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(p.r1, p.r2, t);
  };
  body.distanceAt = (x, y, z) => {
    let s = 0;
    for (let i = 0; i < body.parts.length; i++) {
      const d = dist(body.parts[i], x, y, z);
      body.partDistances[i] = d;
      if (d < 0.3) {
        s += Math.exp(-d / K);
      }
    }
    return s > 0 ? -K * Math.log(s) : 0.3;
  };
  body.cellSize = 0.021;
  body.fieldX = -0.42;
  body.fieldY = -0.03;
  body.fieldZ = Math.min(...body.tailPoints.map((t) => t[2])) - 0.14 * body.tailFluff;
  body.cellsX = 41;
  body.cellsY = Math.ceil(
    (body.headCenter[1] +
      body.headSize *
        Math.max(1.7, body.shape.ear === 'up' && !body.isCat ? 0.98 + 0.72 * (body.shape.earL || 1) : 0) -
      body.fieldY) /
      body.cellSize,
  );
  body.cellsZ = Math.ceil(
    (body.headCenter[2] + body.headSize * Math.max(1.8, 1.36 + body.snoutLength) - body.fieldZ) /
      body.cellSize,
  );
  body.field = new Float32Array(body.cellsX * body.cellsY * body.cellsZ);
  body.cellIndex = (i, j, k) => i + body.cellsX * (j + body.cellsY * k);
  for (let k = 0; k < body.cellsZ; k++) {
    for (let j = 0; j < body.cellsY; j++) {
      for (let i = 0; i < body.cellsX; i++) {
        body.field[body.cellIndex(i, j, k)] = body.distanceAt(
          body.fieldX + i * body.cellSize,
          body.fieldY + j * body.cellSize,
          body.fieldZ + k * body.cellSize,
        );
      }
    }
  }
}
/** Turns the field into triangles (surface nets). */
export function traceSurface(body) {
  const vid = new Int32Array(body.field.length).fill(-1);
  body.positions = [];
  body.indices = [];
  const E = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  for (let k = 0; k < body.cellsZ - 1; k++) {
    for (let j = 0; j < body.cellsY - 1; j++) {
      for (let i = 0; i < body.cellsX - 1; i++) {
        const v = [];
        let m = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = body.field[body.cellIndex(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
          if (v[c] < 0) {
            m |= 1 << c;
          }
        }
        if (m === 0 || m === 255) {
          continue;
        }
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        for (const [a, c] of E) {
          if (v[a] < 0 !== v[c] < 0) {
            const t = v[a] / (v[a] - v[c]);
            sx += lerp(a & 1, c & 1, t);
            sy += lerp((a >> 1) & 1, (c >> 1) & 1, t);
            sz += lerp(a >> 2, c >> 2, t);
            n++;
          }
        }
        vid[body.cellIndex(i, j, k)] = body.positions.length / 3;
        body.positions.push(
          body.fieldX + (i + sx / n) * body.cellSize,
          body.fieldY + (j + sy / n) * body.cellSize,
          body.fieldZ + (k + sz / n) * body.cellSize,
        );
      }
    }
  }
  const quad = (a, b, c, d, f) => {
    if (f) {
      body.indices.push(a, b, c, a, c, d);
    } else {
      body.indices.push(a, c, b, a, d, c);
    }
  };
  for (let k = 1; k < body.cellsZ - 1; k++) {
    for (let j = 1; j < body.cellsY - 1; j++) {
      for (let i = 1; i < body.cellsX - 1; i++) {
        const g = body.field[body.cellIndex(i, j, k)] < 0;
        if (g !== body.field[body.cellIndex(i + 1, j, k)] < 0) {
          quad(
            vid[body.cellIndex(i, j - 1, k - 1)],
            vid[body.cellIndex(i, j, k - 1)],
            vid[body.cellIndex(i, j, k)],
            vid[body.cellIndex(i, j - 1, k)],
            g,
          );
        }
        if (g !== body.field[body.cellIndex(i, j + 1, k)] < 0) {
          quad(
            vid[body.cellIndex(i - 1, j, k - 1)],
            vid[body.cellIndex(i - 1, j, k)],
            vid[body.cellIndex(i, j, k)],
            vid[body.cellIndex(i, j, k - 1)],
            g,
          );
        }
        if (g !== body.field[body.cellIndex(i, j, k + 1)] < 0) {
          quad(
            vid[body.cellIndex(i - 1, j - 1, k)],
            vid[body.cellIndex(i, j - 1, k)],
            vid[body.cellIndex(i, j, k)],
            vid[body.cellIndex(i - 1, j, k)],
            g,
          );
        }
      }
    }
  }
  // surface search used to seat eyes, nose, clothes
}
/** Finds where the eyes and nose sit on the finished surface. */
export function findFeatures(body) {
  body.findSurface = (o, d) => {
    let t = 0;
    for (let i = 0; i < 90; i++) {
      const f = body.distanceAt(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
      if (f < 0.0015) {
        break;
      }
      t += Math.min(f * 0.7, 0.04);
    }
    return vec3(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
  };
  body.findExit = (o, d) => {
    let t = 0;
    while (t < 0.6 && body.distanceAt(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t) < 0) {
      t += 0.004;
    }
    return t;
  };
  const ex = body.isCat ? 0.44 : 0.42;
  const ey = body.isCat ? 0.06 : 0.1;
  body.eyes = [1, -1].map((s) => body.findSurface(body.headPoint(s * ex, ey, 3), [0, 0, -1]));
  body.eyeRadius =
    body.headSize * (body.isCat ? 0.235 : 0.2) * (body.shape.eyeK || 1) * (body.shape.eyeB || 1) * 0.95;
  body.nose = body.findSurface(body.headPoint(0, body.isCat ? -0.2 : -0.18, 3), [0, 0, -1]);
}
