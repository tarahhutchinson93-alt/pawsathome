/**
 * More breeds
 */
import { clamp, color, lerp, noise, pick, smoothstep } from '../../core/helpers.js';
import { BREEDS, mixColor, tabby } from './base-breeds.js';

export let BASE_BREEDS;

export const hashNoise = (a, b, c) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

export const spotDistance = (p, cell, r0, r1, den) => {
  let m = 9;
  const cx = Math.floor(p.x / cell);
  const cy = Math.floor(p.y / cell);
  const cz = Math.floor(p.z / cell);
  for (let i = -1; i < 2; i++) {
    for (let j = -1; j < 2; j++) {
      for (let k = -1; k < 2; k++) {
        const a = cx + i;
        const b = cy + j;
        const c = cz + k;
        if (hashNoise(a + 9, b, c) > den) {
          continue;
        }
        const x = (a + 0.25 + 0.5 * hashNoise(a, b, c)) * cell;
        const y = (b + 0.25 + 0.5 * hashNoise(b, c, a + 3)) * cell;
        const z = (c + 0.25 + 0.5 * hashNoise(c, a, b + 7)) * cell;
        m = Math.min(m, Math.hypot(p.x - x, p.y - y, p.z - z) - lerp(r0, r1, hashNoise(a, c, b + 1)));
      }
    }
  }
  return m;
};

export const mixedBreeds = {};

export function mixedBreed(id) {
  if (mixedBreeds[id]) {
    return mixedBreeds[id];
  }
  const [, a, b, s, wt, cm] = id.split(':');
  const A = BASE_BREEDS[a];
  const B = BASE_BREEDS[b];
  if (!A || !B || A.k !== B.k) {
    return;
  }
  const n = (s | 0) * 7 + 3;
  const r = (i) => hashNoise(n, i, a.length * 3 + b.length);
  const av = (k, d, i) =>
    lerp(A[k] ?? d, B[k] ?? d, clamp(0.3 + 0.4 * r(i) + (wt === 'a' ? -0.3 : wt === 'b' ? 0.3 : 0), 0, 1));
  const E = (wt === 'a' ? 0.2 : wt === 'b' ? 0.8 : r(1)) < 0.5 ? A : B;
  const T = wt ? E : E === A ? B : A;
  const G = cm === 'a' ? 0.2 : cm === 'b' ? 0.8 : r(2);
  const cat = A.k === 'cat';
  const D = {
    k: A.k,
    n: A.n + ' × ' + B.n,
    d: pick(['One of a kind']),
    names: [...A.names, ...B.names],
    c: G < 0.5 ? A.c : B.c,
    eye: (r(3) < 0.5 ? A : B).eye,
    ear: E.ear,
    earL: E.earL,
    ew: E.ew,
    tail: T.tail,
    tf: T.tf,
    puff: (wt ? E : r(4) < 0.5 ? A : B).puff,
    fea: (wt ? E : r(5) < 0.5 ? A : B).fea,
    ct: (G < 0.5 ? A : B).ct,
    curl: (G < 0.5 ? A : B).ct === 'curl' ? 1 : 0,
    wave: (G < 0.5 ? A : B).wave,
    ft: (G < 0.5 ? A : B).ft,
    dome: av('dome', 0, 16),
    jowl: E.jowl,
    fold: E.fold,
    earY: av('earY', 0, 17),
    eyeB: av('eyeB', 1, 18),
    H: av('H', cat ? 0.37 : 0.4, 6),
    L: av('L', 0.5, 7),
    R: av('R', 1, 8),
    slim: av('slim', 1, 9),
    hs: av('hs', 1, 10),
    sn: av('sn', 1, 11),
    sw: av('sw', 1, 12),
    fur: av('fur', 1, 13),
    cheek: av('cheek', 1, 14),
  };
  const X = G < 0.5 ? A : B;
  const Y = G < 0.5 ? B : A;
  const st = r(15);
  D.paint = (c, p, n1, q, w) => {
    const o = color(Y.c);
    Y.paint(o, p, n1, q, w);
    X.paint(c, p, n1, q, w);
    const f = w.head + w.cheek + w.muz + w.ear;
    const m =
      st < 0.34
        ? f * smoothstep(-0.06, 0.1, noise(p.x * 5 + n, p.y * 4, p.z * 4) + 0.05)
        : st < 0.67
          ? (1 - f) * smoothstep(-0.02, 0.07, noise(p.x * 6, p.y * 6 + n, p.z * 5))
          : smoothstep(0.02, 0.1, noise(p.x * 5 + n, p.y * 5, p.z * 5 + n)) * 0.95;
    if (cm !== 'a' && cm !== 'b') {
      c.lerp(o, clamp(m, 0, 1));
    }
  };
  return (mixedBreeds[id] = D);
}

/** Runs once at start-up, in the order listed in app/features.js. */
const moreBreeds = {
  pitbull: {
    k: 'dog',
    n: 'Pit Bull',
    d: 'Big smile, bigger softie',
    names: ['Rosie', 'Tank', 'Petal'],
    ear: 'half',
    tail: 'plain',
    tf: 0.85,
    R: 1.14,
    sw: 1.22,
    sn: 0.85,
    cheek: 1.12,
    fur: 0.55,
    c: '#8a8f9c',
    eye: '#8a6a3a',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#fdfaf5',
        w.paw +
          w.leg * smoothstep(0.2, 0.1, p.y) * 0.9 +
          (w.neck + w.body * 0.6) * smoothstep(0.1, 0.7, n.z) * smoothstep(0.2, 0.02, Math.abs(p.x) - 0.05) +
          w.muz * smoothstep(0.2, 0.02, Math.abs(q.x)) * 0.95 +
          w.body * smoothstep(-0.4, -0.85, n.y),
      );
      mixColor(c, '#fdfaf5', w.head * smoothstep(0.12, 0.04, Math.abs(q.x)) * smoothstep(0.75, 0.5, q.y));
    },
  },
  dalmatian: {
    k: 'dog',
    n: 'Dalmatian',
    d: 'Runs first, asks questions later',
    names: ['Domino', 'Pepper', 'Dotty'],
    ear: 'flop',
    tail: 'plain',
    H: 0.45,
    slim: 0.94,
    sn: 1.15,
    fur: 0.55,
    c: '#fdfcf8',
    eye: '#4a2f1c',
    paint(c, p, n, q, w) {
      const f = w.head + w.cheek + w.muz;
      const s = spotDistance(p, 0.105, 0.022, 0.042, 0.85);
      mixColor(
        c,
        '#2b2829',
        smoothstep(0.008, -0.006, s) * (1 - f * smoothstep(0.1, 0.6, q.z) * 0.55 - w.paw * 0.3),
      );
      mixColor(
        c,
        '#2b2829',
        w.ear * (0.55 + 0.45 * smoothstep(0.02, -0.01, spotDistance(p, 0.13, 0.04, 0.07, 0.9))),
      );
    },
  },
  cocker: {
    k: 'dog',
    n: 'Cocker Spaniel',
    d: 'Silky ears and a merry heart',
    names: ['Maple', 'Clementine', 'Rusty'],
    ear: 'flop',
    earL: 1.38,
    ew: 1.3,
    tail: 'stub',
    H: 0.36,
    fur: 1.4,
    sn: 0.95,
    c: '#c97f3f',
    eye: '#43260f',
    fea: 1,
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#e2a562',
        w.muz * 0.5 + w.leg * 0.6 + w.paw * 0.6 + w.body * smoothstep(0, -0.7, n.y) * 0.8,
      );
      mixColor(c, '#b56a2e', w.ear * 0.7);
      mixColor(c, '#dd9a55', w.head * smoothstep(0.5, 0.9, q.y) * 0.6);
    },
  },
  dachs: {
    k: 'dog',
    n: 'Dachshund',
    d: 'Long dog, long list of demands',
    names: ['Pretzel', 'Sausage', 'Olive'],
    ear: 'flop',
    earL: 1.05,
    tail: 'plain',
    H: 0.235,
    L: 0.76,
    slim: 0.86,
    sn: 1.3,
    sw: 0.88,
    fur: 0.6,
    c: '#7a4226',
    eye: '#33190c',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#c98548',
        w.muz * smoothstep(0.1, -0.3, n.y) +
          w.paw +
          w.leg * smoothstep(0.12, 0.05, p.y) +
          w.head * smoothstep(0.12, 0.05, Math.hypot(Math.abs(q.x) - 0.32, (q.y - 0.45) * 1.2)) +
          w.neck * smoothstep(0.2, 0.8, n.z) * 0.7,
      );
      mixColor(c, '#5a2e1a', w.body * smoothstep(0.2, 0.8, n.y) * 0.6 + w.ear * 0.4);
    },
  },
  bengal: {
    k: 'cat',
    n: 'Bengal',
    d: 'A very small leopard',
    names: ['Kiki', 'Tigger', 'Zuri'],
    c: '#dba35c',
    eye: '#7fc06a',
    slim: 0.95,
    fur: 0.75,
    paint(c, p, n, q, w) {
      const b = w.body + w.leg + w.neck * 0.6;
      const s = spotDistance(p, 0.105, 0.02, 0.036, 0.95);
      mixColor(c, '#4a2b18', b * smoothstep(0.01, -0.004, s) * smoothstep(-0.9, -0.3, n.y));
      mixColor(c, '#b8702f', b * smoothstep(-0.008, -0.02, s) * 0.9);
      tabby(
        c,
        p,
        q,
        {
          body: 0,
          leg: 0,
          tail: w.tail,
          head: w.head,
          cheek: w.cheek,
        },
        '#4a2b18',
      );
      mixColor(
        c,
        '#fbecd2',
        w.muz + (w.body + w.neck) * smoothstep(-0.3, -0.8, n.y) + w.cheek * smoothstep(-0.2, -0.5, q.y),
      );
    },
  },
  shadow: {
    k: 'cat',
    n: 'Black Cat',
    d: 'Brings good luck and little chirps',
    names: ['Salem', 'Olive', 'Inky'],
    c: '#2e2b33',
    eye: '#f0c23a',
    paint(c, p, n, q, w) {
      mixColor(c, '#46414e', w.ear * 0.4 + w.muz * 0.35 + w.paw * 0.2);
    },
  },
};

export function setup() {
  Object.assign(BREEDS, moreBreeds);
  /* mixes: "mix:parentA:parentB:shuffle" */
  BASE_BREEDS = Object.assign({}, BREEDS);
}
