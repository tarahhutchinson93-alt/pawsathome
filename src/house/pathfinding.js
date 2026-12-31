/**
 * Finding a way round the furniture
 */
import { clamp, lerp } from '../core/helpers.js';
import { bowlObstacles, placeBowls } from './bowls.js';
import { OUTINGS } from '../outings/destinations.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';

export const NAV_CELL_SIZE = 0.2;
export let navGrid = null;

export const walkableBounds = () =>
  session.place === 'yard'
    ? OUTINGS[session.outingKey].b
    : {
        x0: -roomState.halfWidth + 0.62,
        x1: roomState.halfWidth - 0.55,
        z0: roomState.backZ + 0.62,
        z1: 2.4,
      };

/** In big places the family stays within this many meters of the pet you are with. */
const STROLL_RADIUS = 6.5;

/** The part of this place that is within a stroll of `x`, which is where your pet is unless you say otherwise. */
export function strollBounds(x = session.selectedPet?.pos.x ?? 0) {
  const area = walkableBounds();
  const center = clamp(x, area.x0, area.x1);
  return {
    ...area,
    x0: Math.max(area.x0, center - STROLL_RADIUS),
    x1: Math.min(area.x1, center + STROLL_RADIUS),
  };
}

/** How far pets keep from the edge of things. */
const PET_CLEARANCE = 0.22;

/** Everything solid here except the bowls, as x, z, turn, width, depth. */
export function furnitureObstacles() {
  if (session.place === 'yard') return OUTINGS[session.outingKey].obs;
  return roomState.items
    .filter((item) => !item.F.flat)
    .map((item) => [item.o.position.x, item.o.position.z, item.o.rotation.y, item.F.w, item.F.d]);
}

export function isInsideObstacle(obstacles, x, z, margin) {
  return obstacles.some(([centerX, centerZ, turn, width, depth]) => {
    const dx = x - centerX;
    const dz = z - centerZ;
    const alongWidth = dx * Math.cos(turn) - dz * Math.sin(turn);
    const alongDepth = dx * Math.sin(turn) + dz * Math.cos(turn);
    return Math.abs(alongWidth) < width / 2 + margin && Math.abs(alongDepth) < depth / 2 + margin;
  });
}

/**
 * Gaps walled in by furniture count as furniture: a pet that hopped down into one could never walk
 * out again. Only the largest open area stays open.
 */
function closePockets(cells, across, deep) {
  const areaOf = new Int32Array(cells.length);
  const sizes = [0];
  for (let start = 0; start < cells.length; start++) {
    if (cells[start] || areaOf[start]) continue;
    const area = sizes.length;
    const queue = [start];
    areaOf[start] = area;
    for (const cell of queue) {
      const column = cell % across;
      const row = (cell - column) / across;
      const neighbors = [
        column > 0 && cell - 1,
        column < across - 1 && cell + 1,
        row > 0 && cell - across,
        row < deep - 1 && cell + across,
      ];
      for (const next of neighbors) {
        if (next === false || cells[next] || areaOf[next]) continue;
        areaOf[next] = area;
        queue.push(next);
      }
    }
    sizes.push(queue.length);
  }
  const largest = sizes.indexOf(Math.max(...sizes));
  areaOf.forEach((area, cell) => {
    if (area && area !== largest) cells[cell] = 1;
  });
}

export function buildNavGrid() {
  const b = walkableBounds();
  const nx = Math.round((b.x1 - b.x0) / NAV_CELL_SIZE) + 1;
  const nz = Math.round((b.z1 - b.z0) / NAV_CELL_SIZE) + 1;
  const g = new Uint8Array(nx * nz);
  placeBowls();
  const obstacles = [...furnitureObstacles(), ...bowlObstacles()];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = b.x0 + i * NAV_CELL_SIZE;
      const z = b.z0 + j * NAV_CELL_SIZE;
      if (isInsideObstacle(obstacles, x, z, PET_CLEARANCE)) {
        g[i + j * nx] = 1;
      }
    }
  }
  closePockets(g, nx, nz);
  navGrid = {
    b,
    nx,
    nz,
    g,
  };
}

export const navCell = (x, z) => [
  clamp(Math.round((x - navGrid.b.x0) / NAV_CELL_SIZE), 0, navGrid.nx - 1),
  clamp(Math.round((z - navGrid.b.z0) / NAV_CELL_SIZE), 0, navGrid.nz - 1),
];

export const blocked = (x, z) => {
  const [i, j] = navCell(x, z);
  return !!navGrid.g[i + j * navGrid.nx];
};

export function freeCell(x, z) {
  const [i, j] = navCell(x, z);
  if (!navGrid.g[i + j * navGrid.nx]) {
    return [clamp(x, navGrid.b.x0, navGrid.b.x1), clamp(z, navGrid.b.z0, navGrid.b.z1)];
  }
  let best = null;
  let bd = 1e9;
  for (let b = 0; b < navGrid.nz; b++) {
    for (let a = 0; a < navGrid.nx; a++) {
      if (!navGrid.g[a + b * navGrid.nx]) {
        const d = (a - i) ** 2 + (b - j) ** 2;
        if (d < bd) {
          bd = d;
          best = [navGrid.b.x0 + a * NAV_CELL_SIZE, navGrid.b.z0 + b * NAV_CELL_SIZE];
        }
      }
    }
  }
  return best || [0, 0.8];
}

export function hasClearLine(x, z, a, b) {
  const n = Math.ceil(Math.hypot(a - x, b - z) / 0.1);
  for (let i = 0; i <= n; i++) {
    if (blocked(lerp(x, a, i / n), lerp(z, b, i / n))) {
      return false;
    }
  }
  return true;
}

export function findRoute(x, z, a, b) {
  if (!navGrid) {
    return [[a, b]];
  }
  const s = freeCell(x, z);
  const e = freeCell(a, b);
  if (hasClearLine(...s, ...e)) {
    return blocked(x, z) ? [s, e] : [e];
  }
  const N = navGrid.nx * navGrid.nz;
  const D = new Float32Array(N).fill(1e9);
  const P = new Int32Array(N).fill(-1);
  const [si, sj] = navCell(...s);
  const [ei, ej] = navCell(...e);
  const S0 = si + sj * navGrid.nx;
  const E = ei + ej * navGrid.nx;
  const H0 = [[0, S0]];
  D[S0] = 0;
  const hd = (i) => Math.hypot((i % navGrid.nx) - ei, ((i / navGrid.nx) | 0) - ej);
  while (H0.length) {
    let m = 0;
    for (let i = 1; i < H0.length; i++) {
      if (H0[i][0] < H0[m][0]) {
        m = i;
      }
    }
    const [, c] = H0[m];
    H0[m] = H0[H0.length - 1];
    H0.pop();
    if (c === E) {
      break;
    }
    const cx = c % navGrid.nx;
    const cz = (c / navGrid.nx) | 0;
    for (let dz = -1; dz < 2; dz++) {
      for (let dx = -1; dx < 2; dx++) {
        if (!dx && !dz) {
          continue;
        }
        const nx = cx + dx;
        const nz1 = cz + dz;
        if (nx < 0 || nz1 < 0 || nx >= navGrid.nx || nz1 >= navGrid.nz) {
          continue;
        }
        const n = nx + nz1 * navGrid.nx;
        if (
          navGrid.g[n] ||
          (dx && dz && (navGrid.g[cx + dx + cz * navGrid.nx] || navGrid.g[cx + (cz + dz) * navGrid.nx]))
        ) {
          continue;
        }
        const d = D[c] + Math.hypot(dx, dz);
        if (d < D[n] - 1e-4) {
          D[n] = d;
          P[n] = c;
          H0.push([d + hd(n), n]);
        }
      }
    }
  }
  if (P[E] < 0) {
    return [e];
  }
  const pts = [];
  for (let c = E; c >= 0; c = P[c]) {
    pts.unshift([
      navGrid.b.x0 + (c % navGrid.nx) * NAV_CELL_SIZE,
      navGrid.b.z0 + ((c / navGrid.nx) | 0) * NAV_CELL_SIZE,
    ]);
  }
  pts[pts.length - 1] = e;
  const out = [];
  let i = 0;
  while (i < pts.length - 1) {
    let j = pts.length - 1;
    while (j > i + 1 && !hasClearLine(...pts[i], ...pts[j])) {
      j--;
    }
    out.push(pts[j]);
    i = j;
  }
  return out;
}
