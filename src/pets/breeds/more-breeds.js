/**
 * Coats and more breeds ct: coat type. smooth, plush, silky, wire or curl. ft: how much longer the fur grows on each part. wave: how wavy silky fur is
 */
import { noise, smoothstep } from '../../core/helpers.js';
import { BREEDS, mixColor, tabby } from './base-breeds.js';
import { BASE_BREEDS, mixedBreed, spotDistance } from './mixed-breeds.js';

export const COAT_TYPES = {
  shiba: {
    ct: 'plush',
    fur: 0.95,
    ft: {
      tail: 1.35,
      chest: 1.15,
    },
  },
  lab: {
    ct: 'smooth',
    fur: 0.66,
    ft: {
      tail: 1.3,
    },
  },
  beagle: {
    ct: 'smooth',
    fur: 0.55,
  },
  corgi: {
    ct: 'plush',
    fur: 1,
    ft: {
      chest: 1.35,
      tail: 1.2,
    },
  },
  husky: {
    ct: 'plush',
    ft: {
      tail: 1.4,
      chest: 1.3,
    },
  },
  poodle: {
    ct: 'curl',
  },
  pitbull: {
    ct: 'smooth',
    fur: 0.42,
  },
  dalmatian: {
    ct: 'smooth',
    fur: 0.42,
  },
  dachs: {
    ct: 'smooth',
    fur: 0.45,
  },
  ginger: {
    ct: 'plush',
    fur: 0.85,
  },
  tuxedo: {
    ct: 'smooth',
    fur: 0.75,
  },
  calico: {
    ct: 'plush',
    fur: 0.85,
  },
  siamese: {
    ct: 'smooth',
    fur: 0.55,
  },
  smoke: {
    ct: 'plush',
    fur: 1.05,
  },
  snow: {
    ct: 'silky',
    wave: 0.18,
    ft: {
      chest: 1.4,
      tail: 1.35,
      belly: 1.2,
    },
  },
  bengal: {
    ct: 'smooth',
    fur: 0.6,
  },
  shadow: {
    ct: 'smooth',
    fur: 0.75,
  },
};

export const tickingAmount = (p, den = 0.7) =>
  smoothstep(0.004, -0.003, spotDistance(p, 0.05, 0.005, 0.011, den));
export const eyePatch = (q, s, r = 0.36) =>
  smoothstep(r, r - 0.12, Math.hypot(q.x - s * 0.44, (q.y - 0.12) * 0.9)) * smoothstep(0, 0.3, q.z);
export const blazeAmount = (q, a = 0.14) =>
  smoothstep(a, a * 0.4, Math.abs(q.x) - Math.max(0, 0.15 - q.y) * 0.2) *
  smoothstep(0.95, 0.7, q.y) *
  smoothstep(0, 0.3, q.z);
export const browDots = (q) => smoothstep(0.13, 0.06, Math.hypot(Math.abs(q.x) - 0.3, (q.y - 0.47) * 1.2));
export const maskAmount = (q, r = 0.7) =>
  smoothstep(r, r * 0.5, Math.hypot(q.x, q.y + 0.1)) * smoothstep(0.15, 0.5, q.z);

export const SPANIEL_BASE = {
  ear: 'flop',
  ct: 'silky',
  ew: 1.3,
  fea: 1,
};

export const MORE_BREEDS = {
  ecocker: {
    ...SPANIEL_BASE,
    k: 'dog',
    n: 'English Cocker Spaniel',
    d: 'Blue roan coat, busy tail, never tired',
    names: ['Bramble', 'Teddy', 'Willow'],
    earL: 1.36,
    earY: -0.08,
    tail: 'stub',
    H: 0.385,
    L: 0.5,
    sn: 1.08,
    fur: 1.15,
    wave: 0.7,
    ft: {
      ear: 1.7,
      chest: 1.35,
      belly: 1.5,
      leg: 1.45,
    },
    c: '#dcdde4',
    eye: '#3f2413',
    paint(c, p, n, q, w) {
      const b = w.body + w.neck + w.leg + w.tail + w.paw * 0.5;
      mixColor(
        c,
        '#2a2a33',
        b *
          (0.3 +
            0.5 *
              smoothstep(
                -0.2,
                0.35,
                noise(p.x * 30, p.y * 28, p.z * 26) + noise(p.x * 9, p.y * 8, p.z * 8) * 0.7,
              )) *
          0.85,
      );
      mixColor(c, '#23222a', b * tickingAmount(p, 0.8));
      mixColor(
        c,
        '#23222a',
        b * smoothstep(0.12, 0.2, noise(p.x * 5 + 2, p.y * 5, p.z * 6)) * smoothstep(-0.3, 0.2, n.y),
      );
      mixColor(c, '#1f1e26', w.ear + (w.head + w.cheek * 0.6) * (1 - blazeAmount(q, 0.17)));
      mixColor(c, '#23222a', w.muz * tickingAmount(p, 0.9));
    },
  },
  springer: {
    ...SPANIEL_BASE,
    k: 'dog',
    n: 'English Springer Spaniel',
    d: 'Springs at everything, brings it back',
    names: ['Scout', 'Hazel', 'Fern'],
    earL: 1.22,
    earY: -0.04,
    tail: 'plain',
    tf: 1.15,
    H: 0.435,
    L: 0.53,
    sn: 1.15,
    fur: 1.05,
    wave: 0.5,
    ft: {
      ear: 1.7,
      chest: 1.5,
      belly: 1.6,
      leg: 1.45,
      tail: 1.8,
    },
    c: '#fffaf1',
    eye: '#5a351b',
    paint(c, p, n, q, w) {
      const L = '#5e3220';
      const m = noise(p.x * 3.4 + 1.2, p.y * 4, p.z * 6.4 + 0.6);
      mixColor(
        c,
        L,
        (w.body * smoothstep(-0.75, -0.25, n.y) + w.tail * 0.5) * smoothstep(-0.02, 0.05, m + 0.17),
      );
      mixColor(
        c,
        L,
        w.ear + (w.head + w.cheek * 0.75 * smoothstep(-0.35, 0, q.y)) * (1 - blazeAmount(q, 0.2)),
      );
      mixColor(c, L, (w.leg + w.paw * 0.7 + w.muz) * tickingAmount(p, 0.55));
    },
  },
  wspringer: {
    ...SPANIEL_BASE,
    k: 'dog',
    n: 'Welsh Springer Spaniel',
    d: 'Rich red patches and a gentle nose',
    names: ['Rowan', 'Poppy', 'Rusty'],
    earL: 1.05,
    earY: 0,
    ew: 1.1,
    tail: 'plain',
    tf: 1.1,
    H: 0.42,
    L: 0.52,
    sn: 1.1,
    fur: 1,
    wave: 0.3,
    ft: {
      ear: 1.4,
      chest: 1.4,
      belly: 1.5,
      leg: 1.35,
      tail: 1.7,
    },
    c: '#fffaf1',
    eye: '#4d2c14',
    paint(c, p, n, q, w) {
      const L = '#a8431f';
      const m = noise(p.x * 3.1, p.y * 4 + 1, p.z * 6 + 2);
      mixColor(
        c,
        L,
        (w.body * smoothstep(-0.6, -0.1, n.y) + w.tail * 0.6) * smoothstep(-0.05, 0.03, m + 0.1),
      );
      mixColor(
        c,
        L,
        w.ear + (w.head + w.cheek * 0.6 * smoothstep(-0.3, 0, q.y)) * (1 - blazeAmount(q, 0.24)),
      );
      mixColor(c, L, w.muz * tickingAmount(p, 0.45));
    },
  },
  clumber: {
    ...SPANIEL_BASE,
    k: 'dog',
    n: 'Clumber Spaniel',
    d: 'Long, low, heavy and wonderfully calm',
    names: ['Barley', 'Winston', 'Dumpling'],
    earL: 1.05,
    earY: -0.02,
    ew: 1.4,
    tail: 'stub',
    H: 0.315,
    L: 0.63,
    R: 1.26,
    hs: 1.1,
    sw: 1.26,
    sn: 0.92,
    cheek: 1.16,
    jowl: 1,
    fur: 1.12,
    wave: 0.25,
    ft: {
      ear: 1.4,
      chest: 1.5,
      belly: 1.5,
      leg: 1.35,
    },
    c: '#fffbf2',
    eye: '#a4683a',
    nose: '#a8705c',
    paint(c, p, n, q, w) {
      const L = '#e2ae62';
      mixColor(c, L, w.ear * 0.92);
      mixColor(c, L, (w.head + w.cheek * 0.3) * Math.max(eyePatch(q, 1, 0.34), eyePatch(q, -1, 0.3)) * 0.85);
      mixColor(c, L, (w.muz + w.paw * 0.6) * tickingAmount(p, 0.5) * 0.8);
      mixColor(
        c,
        L,
        w.body *
          smoothstep(0.19, 0.25, noise(p.x * 4 + 3, p.y * 4, p.z * 4 + 1)) *
          smoothstep(-0.2, 0.3, n.y) *
          0.8 +
          w.tail * 0.55,
      );
    },
  },
  cavalier: {
    ...SPANIEL_BASE,
    k: 'dog',
    n: 'Cavalier King Charles Spaniel',
    d: 'A lap dog with a royal wardrobe of fur',
    names: ['Darcy', 'Rosie', 'Bea'],
    earL: 1.42,
    earY: 0,
    tail: 'plain',
    tf: 1.05,
    H: 0.325,
    L: 0.48,
    sn: 0.66,
    fur: 1.15,
    wave: 0.4,
    dome: 0.6,
    eyeB: 1.12,
    ft: {
      ear: 1.8,
      chest: 1.6,
      belly: 1.4,
      leg: 1.4,
      tail: 2.1,
    },
    c: '#fffaf1',
    eye: '#2e180d',
    paint(c, p, n, q, w) {
      const L = '#a34a22';
      const m = noise(p.x * 3.6 + 5, p.y * 4, p.z * 5);
      mixColor(c, L, (w.body * smoothstep(-0.4, 0.1, n.y) + w.tail * 0.4) * smoothstep(0, 0.07, m + 0.12));
      mixColor(
        c,
        L,
        w.ear + (w.head + w.cheek * 0.55 * smoothstep(-0.3, 0, q.y)) * (1 - blazeAmount(q, 0.2)),
      );
      mixColor(c, L, w.head * smoothstep(0.08, 0.04, Math.hypot(q.x, q.y - 0.68)));
    },
  },
  golden: {
    k: 'dog',
    n: 'Golden Retriever',
    d: 'Will carry your shoe to you, proudly',
    names: ['Honey', 'Goldie', 'Cooper'],
    ear: 'flop',
    earL: 0.92,
    tail: 'plain',
    tf: 1.2,
    H: 0.45,
    L: 0.54,
    sn: 1.12,
    R: 1.05,
    ct: 'silky',
    wave: 0.4,
    fur: 1.15,
    ft: {
      chest: 1.7,
      belly: 1.6,
      leg: 1.35,
      tail: 2.2,
      ear: 1.15,
    },
    c: '#dca15a',
    eye: '#3d2210',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#f0c98c',
        (w.neck + w.body) * smoothstep(0.1, 0.8, n.z) * 0.7 +
          w.body * smoothstep(0, -0.7, n.y) * 0.8 +
          w.tail * smoothstep(0.2, -0.5, n.y) * 0.8 +
          w.leg * smoothstep(0, -0.6, n.z) * 0.7 +
          w.muz * 0.45,
      );
      mixColor(c, '#c58443', w.ear * 0.8);
    },
  },
  collie: {
    k: 'dog',
    n: 'Border Collie',
    d: 'Has already organised your socks',
    names: ['Skye', 'Fly', 'Jess'],
    ear: 'half',
    earL: 1.05,
    tail: 'plain',
    tf: 1.25,
    H: 0.435,
    L: 0.55,
    sn: 1.15,
    slim: 0.95,
    ct: 'silky',
    wave: 0.22,
    fur: 1.2,
    ft: {
      chest: 1.8,
      belly: 1.4,
      tail: 2,
      leg: 1.25,
      ear: 1.2,
    },
    c: '#26252b',
    eye: '#5b3217',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#fffdf8',
        w.neck * 1.05 +
          w.body * smoothstep(0.02, 0.16, p.z) * smoothstep(0.25, -0.2, n.y) +
          w.body * smoothstep(-0.3, -0.7, n.y) +
          w.paw +
          w.leg * smoothstep(0.24, 0.14, p.y) +
          w.muz,
      );
      mixColor(c, '#fffdf8', w.head * blazeAmount(q, 0.17) + w.cheek * smoothstep(0.1, -0.3, q.y) * 0.5);
      mixColor(c, '#fffdf8', w.tail * smoothstep(0.62, 0.7, p.y));
    },
  },
  aussie: {
    k: 'dog',
    n: 'Australian Shepherd',
    d: 'Marbled coat, endless ideas',
    names: ['Indie', 'Juniper', 'Blue'],
    ear: 'half',
    earL: 0.95,
    tail: 'stub',
    H: 0.43,
    L: 0.54,
    sn: 1.08,
    ct: 'silky',
    wave: 0.35,
    fur: 1.2,
    ft: {
      chest: 1.7,
      belly: 1.4,
      leg: 1.35,
      ear: 1.2,
    },
    c: '#98a2b0',
    eye: '#6fb4e2',
    paint(c, p, n, q, w) {
      const b = w.body + w.leg * 0.6 + w.head + w.ear + w.neck * 0.6 + w.tail + w.cheek * 0.6;
      const m = noise(p.x * 13, p.y * 12, p.z * 11) + noise(p.x * 6, p.y * 6 + 2, p.z * 6) * 0.8;
      mixColor(c, '#2b2c33', b * smoothstep(0.1, 0.26, m));
      mixColor(c, '#c5ccd6', b * smoothstep(-0.2, -0.4, m) * 0.7);
      mixColor(
        c,
        '#b8713a',
        w.leg * smoothstep(0.3, 0.2, p.y) +
          w.cheek * 0.8 * smoothstep(0.15, -0.2, q.y) +
          w.head * browDots(q),
      );
      mixColor(
        c,
        '#fffdf8',
        w.paw +
          w.leg * smoothstep(0.15, 0.1, p.y) +
          w.neck * smoothstep(-0.2, 0.5, n.z) +
          w.body * smoothstep(0.1, 0.8, n.z) * 0.9 +
          w.muz * 0.95 +
          w.head * blazeAmount(q, 0.12) +
          w.body * smoothstep(-0.4, -0.8, n.y),
      );
    },
  },
  gsd: {
    k: 'dog',
    n: 'German Shepherd',
    d: 'Noble face, secretly a big baby',
    names: ['Kaiser', 'Nala', 'Bruno'],
    ear: 'up',
    earL: 1.28,
    tail: 'plain',
    tf: 1.5,
    H: 0.465,
    L: 0.56,
    sn: 1.24,
    ct: 'plush',
    fur: 1.02,
    ft: {
      tail: 1.5,
      chest: 1.3,
    },
    c: '#c19666',
    eye: '#4a2a12',
    paint(c, p, n, q, w) {
      const s = smoothstep(-0.4, -0.02, n.y + noise(p.z * 8, p.x * 6, 1) * 0.18);
      mixColor(
        c,
        '#2a2523',
        w.body * s * smoothstep(0.3, 0.16, p.z) +
          w.neck * smoothstep(0.1, 0.5, -n.z) * 0.8 +
          w.tail * smoothstep(-0.3, 0.3, n.y) * 0.9,
      );
      mixColor(
        c,
        '#2a2523',
        w.muz * 0.95 + w.head * maskAmount(q, 0.62) * 0.55 + w.ear * smoothstep(0.2, -0.4, n.z) * 0.8,
      );
      mixColor(c, '#e3b98a', w.body * smoothstep(-0.3, -0.8, n.y) * 0.6 + w.paw * 0.5 + w.cheek * 0.3);
    },
  },
  berner: {
    k: 'dog',
    n: 'Bernese Mountain Dog',
    d: 'A gentle giant in a tuxedo',
    names: ['Heidi', 'Otto', 'Bear'],
    ear: 'flop',
    earL: 0.9,
    tail: 'plain',
    tf: 1.45,
    H: 0.46,
    L: 0.57,
    R: 1.18,
    hs: 1.05,
    sn: 0.98,
    sw: 1.12,
    ct: 'silky',
    wave: 0.3,
    fur: 1.35,
    ft: {
      chest: 1.5,
      tail: 1.8,
      belly: 1.3,
      leg: 1.2,
    },
    c: '#24222a',
    eye: '#3a200f',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#a8552a',
        w.leg * smoothstep(0.32, 0.22, p.y) +
          w.cheek * smoothstep(0.2, -0.15, q.y) * 0.95 +
          w.head * browDots(q),
      );
      mixColor(
        c,
        '#fffdf8',
        w.paw +
          w.leg * smoothstep(0.11, 0.07, p.y) +
          w.muz * smoothstep(0.34, 0.12, Math.abs(q.x)) +
          w.head * blazeAmount(q, 0.12) +
          (w.neck + w.body) * smoothstep(0.25, 0.75, n.z) * smoothstep(0.17, 0.07, Math.abs(p.x)),
      );
      mixColor(c, '#fffdf8', w.tail * smoothstep(0.68, 0.76, p.y));
    },
  },
  frenchie: {
    k: 'dog',
    n: 'French Bulldog',
    d: 'Snores like a tiny motorbike',
    names: ['Gus', 'Margot', 'Beans'],
    ear: 'up',
    earL: 0.98,
    ew: 1.2,
    tail: 'stub',
    tf: 0.7,
    H: 0.3,
    L: 0.46,
    R: 1.24,
    hs: 1.1,
    sn: 0.35,
    sw: 1.28,
    cheek: 1.18,
    jowl: 1,
    ct: 'smooth',
    fur: 0.4,
    c: '#5b4a42',
    eye: '#2f1a10',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#2b2220',
        (w.body + w.leg * 0.7 + w.head + w.neck) *
          smoothstep(
            0.15,
            0.6,
            Math.sin(p.z * 58 + Math.sin(p.y * 17 + p.x * 9) * 1.7 + noise(p.x * 14, p.y * 9, p.z * 12) * 4),
          ) *
          0.7,
      );
      mixColor(
        c,
        '#fdf8f0',
        (w.neck + w.body) * smoothstep(0.2, 0.7, n.z) * smoothstep(0.2, 0.08, Math.abs(p.x)) +
          w.head * blazeAmount(q, 0.07),
      );
      mixColor(c, '#2b2422', w.muz * 0.75);
    },
  },
  pug: {
    k: 'dog',
    n: 'Pug',
    d: 'Follows you to the fridge, every time',
    names: ['Doug', 'Pickle', 'Mabel'],
    ear: 'flop',
    earL: 0.5,
    ew: 1,
    earY: 0.12,
    tail: 'curl',
    tf: 0.72,
    H: 0.295,
    L: 0.45,
    R: 1.22,
    hs: 1.1,
    sn: 0.34,
    sw: 1.24,
    cheek: 1.18,
    jowl: 1,
    ct: 'smooth',
    fur: 0.42,
    eyeB: 1.12,
    c: '#e2bd8a',
    eye: '#2a160c',
    paint(c, p, n, q, w) {
      mixColor(c, '#2b2321', w.ear * 0.95 + w.muz + (w.head + w.cheek) * maskAmount(q, 0.72) * 0.8);
      mixColor(c, '#6b5240', w.body * smoothstep(0.85, 1, n.y) * 0.35);
      mixColor(
        c,
        '#5a4335',
        w.head *
          smoothstep(0.05, 0.02, Math.abs(q.y - 0.55 - 0.06 * Math.cos(q.x * 9))) *
          smoothstep(0.4, 0.2, Math.abs(q.x)) *
          smoothstep(0.2, 0.5, q.z) *
          0.7,
      );
    },
  },
  boxer: {
    k: 'dog',
    n: 'Boxer',
    d: 'Wiggles from nose to tail',
    names: ['Rocky', 'Ruby', 'Champ'],
    ear: 'flop',
    earL: 0.72,
    tail: 'stub',
    H: 0.47,
    L: 0.52,
    R: 1.06,
    sn: 0.68,
    sw: 1.24,
    cheek: 1.06,
    jowl: 1,
    ct: 'smooth',
    fur: 0.4,
    c: '#c98f55',
    eye: '#3b210f',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#fdf8f0',
        w.paw +
          w.leg * smoothstep(0.17, 0.1, p.y) +
          (w.neck + w.body) * smoothstep(0.25, 0.75, n.z) * smoothstep(0.2, 0.08, Math.abs(p.x)),
      );
      mixColor(c, '#2b2220', w.muz * 0.95 + (w.head + w.cheek) * maskAmount(q, 0.5) * 0.6);
      mixColor(c, '#fdf8f0', w.head * blazeAmount(q, 0.08) + w.muz * smoothstep(0.09, 0.04, Math.abs(q.x)));
    },
  },
  chi: {
    k: 'dog',
    n: 'Chihuahua',
    d: 'Pocket-sized. Opinions are not',
    names: ['Taco', 'Coco', 'Paco'],
    ear: 'up',
    earL: 1.42,
    ew: 1.15,
    tail: 'curl',
    tf: 0.62,
    H: 0.29,
    L: 0.4,
    R: 0.86,
    hs: 1.08,
    sn: 0.62,
    sw: 0.82,
    dome: 0.7,
    eyeB: 1.12,
    ct: 'smooth',
    fur: 0.42,
    c: '#d9a566',
    eye: '#33190c',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#fbeeda',
        w.muz * 0.8 +
          w.body * smoothstep(0, -0.6, n.y) +
          (w.neck + w.body) * smoothstep(0.3, 0.8, n.z) * 0.8 +
          w.paw * 0.8 +
          w.head * browDots(q) * 0.7,
      );
    },
  },
  yorkie: {
    k: 'dog',
    n: 'Yorkshire Terrier',
    d: 'Tiny, glossy, extremely in charge',
    names: ['Pippa', 'Winnie', 'Alfie'],
    ear: 'up',
    earL: 0.82,
    tail: 'plain',
    tf: 0.8,
    H: 0.265,
    L: 0.44,
    R: 0.92,
    sn: 0.72,
    ct: 'silky',
    wave: 0.08,
    fur: 1.55,
    ft: {
      head: 1.5,
      cheek: 1.6,
      muz: 2.6,
      belly: 1.5,
      leg: 1.6,
      chest: 1.3,
    },
    c: '#59606e',
    eye: '#2a160c',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#c98a48',
        w.head +
          w.cheek +
          w.muz +
          w.ear * 0.9 +
          (w.neck + w.body) * smoothstep(0.1, 0.6, n.z) +
          w.leg * smoothstep(0.24, 0.14, p.y) +
          w.paw,
      );
      mixColor(c, '#e2b277', w.head * smoothstep(0.2, 0.7, q.y) * 0.6 + w.muz * 0.4);
    },
  },
  schnauzer: {
    k: 'dog',
    n: 'Miniature Schnauzer',
    d: 'Distinguished beard, dramatic eyebrows',
    names: ['Fritz', 'Greta', 'Pepper'],
    ear: 'half',
    earL: 0.95,
    tail: 'stub',
    H: 0.37,
    L: 0.47,
    sn: 1.02,
    sw: 1.12,
    ct: 'wire',
    fur: 0.95,
    ft: {
      muz: 3.6,
      brow: 2.4,
      leg: 1.7,
      belly: 1.3,
    },
    c: '#70747b',
    eye: '#26150c',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#3f4248',
        (w.body + w.head + w.neck + w.ear) *
          smoothstep(-0.1, 0.5, noise(p.x * 30, p.y * 30, p.z * 30)) *
          0.5 +
          w.ear * 0.4,
      );
      mixColor(
        c,
        '#e9e8e4',
        w.muz +
          w.cheek * smoothstep(0.1, -0.3, q.y) +
          w.head * smoothstep(0.17, 0.09, Math.hypot(Math.abs(q.x) - 0.32, (q.y - 0.45) * 1.3)) +
          w.leg * smoothstep(0.27, 0.17, p.y) +
          w.paw +
          (w.neck + w.body) * smoothstep(0.35, 0.85, n.z) * 0.7 +
          w.body * smoothstep(-0.3, -0.8, n.y),
      );
    },
  },
  westie: {
    k: 'dog',
    n: 'West Highland Terrier',
    d: 'A small white cloud with a plan',
    names: ['Mac', 'Bonnie', 'Angus'],
    ear: 'up',
    earL: 0.76,
    tail: 'plain',
    tf: 1,
    H: 0.295,
    L: 0.47,
    sn: 0.86,
    ct: 'wire',
    fur: 1.2,
    ft: {
      head: 1.35,
      cheek: 1.7,
      muz: 2.2,
      belly: 1.5,
      leg: 1.4,
    },
    c: '#fbf8f1',
    eye: '#24140c',
    paint(c, p, n, q, w) {
      mixColor(c, '#ece2d2', w.muz * 0.35 + w.paw * 0.4 + w.body * smoothstep(-0.2, -0.8, n.y) * 0.3);
    },
  },
  doodle: {
    k: 'dog',
    n: 'Goldendoodle',
    d: 'Mostly curls, all heart',
    names: ['Waffles', 'Murphy', 'Penny'],
    ear: 'flop',
    earL: 1.05,
    ew: 1.25,
    tail: 'plain',
    tf: 1.5,
    H: 0.445,
    L: 0.52,
    sn: 0.98,
    ct: 'curl',
    curl: 1,
    fur: 1.55,
    ft: {
      tail: 1.4,
      muz: 1.8,
      ear: 1.2,
    },
    c: '#dfa869',
    eye: '#3a200f',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#f0cb98',
        w.muz * 0.7 +
          w.body * smoothstep(0, -0.7, n.y) * 0.6 +
          w.paw * 0.5 +
          w.head * smoothstep(0.4, 0.9, q.y) * 0.5,
      );
      mixColor(c, '#cb8f50', w.ear * 0.6);
    },
  },
  coon: {
    k: 'cat',
    n: 'Maine Coon',
    d: 'Enormous, polite, slightly lion',
    names: ['Odin', 'Aspen', 'Leo'],
    earL: 1.36,
    H: 0.42,
    L: 0.6,
    R: 1.12,
    sn: 1.25,
    sw: 1.1,
    tf: 1.7,
    ct: 'silky',
    wave: 0.14,
    fur: 1.5,
    ft: {
      chest: 1.7,
      tail: 1.7,
      belly: 1.4,
      cheek: 1.3,
    },
    c: '#9a7650',
    eye: '#c9a63a',
    paint(c, p, n, q, w) {
      tabby(c, p, q, w, '#3b2a1d');
      mixColor(
        c,
        '#e8d6bb',
        w.muz +
          (w.neck + w.body) * smoothstep(0.2, 0.8, n.z) * 0.8 +
          w.body * smoothstep(-0.1, -0.7, n.y) * 0.7 +
          w.paw * 0.6 +
          w.cheek * smoothstep(-0.1, -0.5, q.y),
      );
    },
  },
  ragdoll: {
    k: 'cat',
    n: 'Ragdoll',
    d: 'Goes floppy when you pick them up',
    names: ['Willow', 'Milo', 'Cleo'],
    H: 0.385,
    L: 0.56,
    R: 1.08,
    tf: 1.55,
    ct: 'silky',
    wave: 0.12,
    fur: 1.5,
    ft: {
      chest: 1.6,
      tail: 1.6,
      belly: 1.3,
    },
    c: '#f3e6d3',
    eye: '#5aa7ea',
    paint(c, p, n, q, w) {
      mixColor(c, '#6d5649', w.ear * 0.95 + w.tail * 0.95 + w.leg * smoothstep(0.32, 0.12, p.y) * 0.8);
      mixColor(c, '#7a6254', (w.head + w.cheek) * maskAmount(q, 0.85) * 0.85);
      mixColor(
        c,
        '#fffdf8',
        w.muz +
          w.paw +
          w.leg * smoothstep(0.12, 0.08, p.y) +
          w.head * blazeAmount(q, 0.13) +
          (w.neck + w.body) * smoothstep(0.2, 0.8, n.z),
      );
    },
  },
  rblue: {
    k: 'cat',
    n: 'Russian Blue',
    d: 'Quiet, silvery, watches everything',
    names: ['Sasha', 'Misha', 'Nova'],
    slim: 0.9,
    H: 0.395,
    hs: 0.97,
    sn: 1.1,
    earL: 1.12,
    ct: 'plush',
    fur: 0.66,
    c: '#7f8a9c',
    eye: '#7cc46a',
    paint(c, p, n, q, w) {
      mixColor(c, '#99a4b5', w.muz * 0.5 + w.body * smoothstep(0.4, -0.8, n.y) * 0.35);
    },
  },
  tortie: {
    k: 'cat',
    n: 'Tortoiseshell',
    d: 'Two colors, one enormous attitude',
    names: ['Ember', 'Maple', 'Pepper'],
    ct: 'plush',
    fur: 0.85,
    c: '#2f2a2b',
    eye: '#d9a93a',
    paint(c, p, n, q, w) {
      const m = noise(p.x * 9 + 4, p.y * 10, p.z * 9) + noise(p.x * 21, p.y * 19, p.z * 20) * 0.6;
      const b = w.body + w.tail + w.head + w.ear + w.leg + w.neck + w.cheek + w.paw;
      mixColor(c, '#c8742f', b * smoothstep(0.06, 0.16, m));
      mixColor(c, '#e2a55e', b * smoothstep(0.3, 0.42, m) * 0.7);
      mixColor(
        c,
        '#c8742f',
        (w.head + w.cheek + w.muz) * smoothstep(0, 0.06, q.x) * smoothstep(0.5, 0.3, q.y) * 0.9,
      );
    },
  },
  silver: {
    k: 'cat',
    n: 'Silver Tabby',
    d: 'Looks expensive. Knows it',
    names: ['Sterling', 'Ash', 'Willa'],
    ct: 'plush',
    fur: 0.8,
    c: '#c3c8cf',
    eye: '#8fc05a',
    paint(c, p, n, q, w) {
      tabby(c, p, q, w, '#2f3238');
      mixColor(
        c,
        '#f4f5f6',
        w.muz +
          (w.body + w.neck) * smoothstep(-0.1, -0.7, n.y) +
          w.cheek * smoothstep(-0.2, -0.5, q.y) +
          w.paw * 0.4,
      );
    },
  },
  persian: {
    k: 'cat',
    n: 'Persian',
    d: 'Was born on a velvet cushion',
    names: ['Duchess', 'Truffle', 'Pasha'],
    sn: 0.35,
    hs: 1.08,
    R: 1.1,
    H: 0.33,
    earL: 0.7,
    cheek: 1.18,
    eyeB: 1.08,
    tf: 1.8,
    ct: 'silky',
    wave: 0.16,
    fur: 1.75,
    ft: {
      chest: 1.5,
      cheek: 1.4,
      tail: 1.4,
      belly: 1.3,
    },
    c: '#e2b277',
    eye: '#d98c2b',
    paint(c, p, n, q, w) {
      mixColor(
        c,
        '#f6e3c6',
        w.muz * 0.7 +
          (w.neck + w.body) * smoothstep(0.1, 0.8, n.z) * 0.7 +
          w.body * smoothstep(0, -0.7, n.y) * 0.7 +
          w.paw * 0.6,
      );
      mixColor(c, '#cf9552', w.ear * 0.5 + w.head * smoothstep(0.4, 0.9, q.y) * 0.4);
    },
  },
};

export /* small terriers, more Chihuahuas, short-legged and blue cats */
const paintJackRussell = (c, p, n, q, w) => {
  const T = '#b9743a';
  const K = '#3a2a22';
  const m = noise(p.x * 3.2 + 2.4, p.y * 4, p.z * 5.2 + 3.1);
  mixColor(
    c,
    T,
    w.ear + (w.head + w.cheek * 0.75 * smoothstep(-0.4, -0.05, q.y)) * (1 - blazeAmount(q, 0.19)),
  );
  mixColor(
    c,
    K,
    w.ear * smoothstep(0.3, -0.3, n.z) * 0.35 +
      w.head * Math.max(eyePatch(q, 1, 0.3), eyePatch(q, -1, 0.3)) * 0.4,
  );
  mixColor(c, T, w.tail * smoothstep(0.52, 0.44, p.y));
  mixColor(
    c,
    K,
    w.body * smoothstep(0.12, 0.2, m) * smoothstep(-0.35, 0.1, n.y) * smoothstep(0.16, 0.05, p.z),
  );
  mixColor(c, T, w.body * smoothstep(-0.2, -0.27, p.z) * smoothstep(-0.1, 0.35, n.y) * 0.95);
};

export const chihuahuaPainter = (b, t, wh) => (c, p, n, q, w) => {
  mixColor(c, b, w.body + w.head + w.ear + w.neck + w.tail + w.leg + w.cheek * 0.7);
  mixColor(
    c,
    t,
    w.leg * smoothstep(0.2, 0.13, p.y) +
      w.paw +
      w.cheek * smoothstep(0.15, -0.15, q.y) +
      w.muz +
      w.head * browDots(q),
  );
  mixColor(
    c,
    wh,
    (w.neck + w.body) * smoothstep(0.35, 0.8, n.z) * 0.95 +
      w.muz * smoothstep(0.1, 0.04, Math.abs(q.x)) * 0.8 +
      w.paw * 0.5,
  );
};

export const BREED_GROUPS = [
  ['Spaniels', ['cocker', 'ecocker', 'springer', 'wspringer', 'clumber', 'cavalier']],
  ['Retrievers and doodles', ['lab', 'golden', 'doodle', 'poodle']],
  ['Herders and workers', ['collie', 'aussie', 'gsd', 'corgi', 'berner', 'husky', 'shiba']],
  ['Hounds and terriers', ['beagle', 'dachs', 'jack', 'jackr', 'yorkie', 'schnauzer', 'westie']],
  ['Bullies, boxers and spots', ['pitbull', 'boxer', 'frenchie', 'pug', 'dalmatian']],
  ['Chihuahuas', ['chi', 'chib', 'chil']],
  [
    'Shorthair cats',
    [
      'ginger',
      'tuxedo',
      'calico',
      'tortie',
      'silver',
      'smoke',
      'rblue',
      'frblue',
      'siamese',
      'siamb',
      'munch',
      'bengal',
      'shadow',
    ],
  ],
  ['Longhair cats', ['coon', 'coons', 'ragdoll', 'persian', 'snow', 'munchl']],
];
export const breedList = (k) => BREED_GROUPS.flatMap((g) => g[1]).filter((b) => BASE_BREEDS[b].k === k);
export const baseBreedOf = (id) =>
  typeof id === 'string'
    ? Object.hasOwn(BASE_BREEDS, id)
      ? BASE_BREEDS[id]
      : id.startsWith('mix:')
        ? mixedBreed(id) || null
        : null
    : null;

export const fillBreedSelect = (s, k, v) => {
  s.replaceChildren(
    ...BREED_GROUPS.map(([n, l]) => {
      const g = document.createElement('optgroup');
      g.label = n;
      for (const b of l) {
        if (!k || BASE_BREEDS[b].k === k) {
          const o = document.createElement('option');
          o.value = b;
          o.textContent = BASE_BREEDS[b].n;
          g.append(o);
        }
      }
      return g;
    }).filter((g) => g.children.length),
  );
  if (v) {
    s.value = v;
  }
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  for (const k in COAT_TYPES) {
    Object.assign(BREEDS[k], COAT_TYPES[k]);
    Object.assign(BASE_BREEDS[k], COAT_TYPES[k]);
  }
  Object.assign(MORE_BREEDS, {
    jack: {
      k: 'dog',
      n: 'Jack Russell Terrier',
      d: 'Small dog, rocket engine',
      names: ['Eddie', 'Rocket', 'Milo'],
      ear: 'half',
      earL: 0.72,
      ew: 0.95,
      earY: 0.05,
      tail: 'plain',
      tf: 0.72,
      H: 0.335,
      L: 0.45,
      R: 0.94,
      sn: 1,
      sw: 0.96,
      ct: 'smooth',
      fur: 0.42,
      c: '#fffbf3',
      eye: '#2f1a0e',
      paint: paintJackRussell,
    },
    jackr: {
      k: 'dog',
      n: 'Rough-coat Jack Russell',
      d: 'Same rocket, scruffier paint job',
      names: ['Scruff', 'Pip', 'Whisky'],
      ear: 'half',
      earL: 0.74,
      ew: 0.95,
      earY: 0.05,
      tail: 'plain',
      tf: 0.95,
      H: 0.34,
      L: 0.45,
      R: 0.96,
      sn: 0.98,
      ct: 'wire',
      fur: 0.95,
      ft: {
        muz: 2.4,
        brow: 1.7,
        cheek: 1.3,
        leg: 1.15,
      },
      c: '#fffbf3',
      eye: '#2f1a0e',
      paint: paintJackRussell,
    },
    chil: {
      k: 'dog',
      n: 'Long-haired Chihuahua',
      d: 'Pocket-sized, with feathers',
      names: ['Lola', 'Biscotti', 'Rio'],
      ear: 'up',
      earL: 1.36,
      ew: 1.15,
      tail: 'curl',
      tf: 1.35,
      H: 0.29,
      L: 0.41,
      R: 0.9,
      hs: 1.06,
      sn: 0.62,
      sw: 0.84,
      dome: 0.7,
      eyeB: 1.12,
      ct: 'silky',
      wave: 0.18,
      fur: 0.95,
      ft: {
        ear: 1.7,
        chest: 1.8,
        tail: 2.2,
        belly: 1.3,
        leg: 1.15,
      },
      c: '#e8b777',
      eye: '#33190c',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#fff4e2',
          w.muz * 0.9 +
            w.body * smoothstep(0, -0.6, n.y) +
            (w.neck + w.body) * smoothstep(0.2, 0.7, n.z) +
            w.paw +
            w.head * blazeAmount(q, 0.1),
        );
        mixColor(c, '#b9793c', w.ear * 0.65 + w.body * smoothstep(0.5, 0.95, n.y) * 0.3);
      },
    },
    chib: {
      k: 'dog',
      n: 'Black and tan Chihuahua',
      d: 'Runs the whole household',
      names: ['Pepe', 'Frida', 'Nacho'],
      ear: 'up',
      earL: 1.42,
      ew: 1.15,
      tail: 'curl',
      tf: 0.62,
      H: 0.29,
      L: 0.4,
      R: 0.86,
      hs: 1.08,
      sn: 0.62,
      sw: 0.82,
      dome: 0.7,
      eyeB: 1.12,
      ct: 'smooth',
      fur: 0.42,
      c: '#25211f',
      eye: '#33190c',
      paint: chihuahuaPainter('#25211f', '#b9713a', '#fff6e8'),
    },
    coons: {
      k: 'cat',
      n: 'Silver Maine Coon',
      d: 'A small snow lion with good manners',
      names: ['Freya', 'Storm', 'Bjorn'],
      earL: 1.36,
      H: 0.42,
      L: 0.6,
      R: 1.12,
      sn: 1.25,
      sw: 1.1,
      tf: 1.7,
      ct: 'silky',
      wave: 0.14,
      fur: 1.5,
      ft: {
        chest: 1.7,
        tail: 1.7,
        belly: 1.4,
        cheek: 1.3,
      },
      c: '#b9bdc4',
      eye: '#9cc25a',
      paint(c, p, n, q, w) {
        tabby(c, p, q, w, '#33343a');
        mixColor(
          c,
          '#fbfaf7',
          w.muz +
            (w.neck + w.body) * smoothstep(0.2, 0.8, n.z) +
            w.body * smoothstep(-0.1, -0.7, n.y) * 0.8 +
            w.paw +
            w.cheek * smoothstep(-0.1, -0.5, q.y),
        );
      },
    },
    siamb: {
      k: 'cat',
      n: 'Blue-point Siamese',
      d: 'Tells you about its day, at length',
      names: ['Indigo', 'Suki', 'Echo'],
      c: '#eeeae6',
      eye: '#5ab4f0',
      paint(c, p, n, q, w) {
        mixColor(c, '#7d879a', w.ear + w.tail + w.leg * smoothstep(0.26, 0.1, p.y) + w.paw * 0.95);
        mixColor(c, '#7d879a', (w.head + w.cheek) * maskAmount(q, 0.72) * 0.95 + w.muz * 0.95);
      },
    },
    frblue: {
      k: 'cat',
      n: 'French Blue (Chartreux)',
      d: 'Woolly blue coat, copper eyes, tiny smile',
      names: ['Bleu', 'Colette', 'Remy'],
      hs: 1.08,
      H: 0.355,
      L: 0.54,
      R: 1.16,
      sn: 0.88,
      sw: 1.08,
      cheek: 1.2,
      earL: 0.92,
      tf: 1.12,
      ct: 'plush',
      fur: 0.98,
      ft: {
        cheek: 1.15,
        chest: 1.15,
      },
      c: '#838c9d',
      eye: '#d9862b',
      nose: '#5d6476',
      paint(c, p, n, q, w) {
        mixColor(c, '#9ba4b4', w.muz * 0.55 + w.body * smoothstep(0.3, -0.8, n.y) * 0.4 + w.cheek * 0.2);
      },
    },
    munch: {
      k: 'cat',
      n: 'Munchkin',
      d: 'Short legs, full-size ambitions',
      names: ['Tater', 'Button', 'Minnie'],
      H: 0.225,
      L: 0.53,
      R: 1.04,
      hs: 1.05,
      sn: 0.92,
      cheek: 1.08,
      tf: 1.05,
      ct: 'plush',
      fur: 0.85,
      c: '#d9a066',
      eye: '#8fb84a',
      paint(c, p, n, q, w) {
        tabby(c, p, q, w, '#a5642c');
        mixColor(
          c,
          '#fffaf0',
          w.muz +
            (w.neck + w.body) * smoothstep(0.2, 0.7, n.z) +
            w.body * smoothstep(-0.1, -0.6, n.y) +
            w.paw +
            w.leg * smoothstep(0.13, 0.08, p.y) +
            w.cheek * smoothstep(-0.1, -0.45, q.y) +
            w.head * blazeAmount(q, 0.08),
        );
      },
    },
    munchl: {
      k: 'cat',
      n: 'Long-haired Munchkin',
      d: 'A feather duster on tiny paws',
      names: ['Truffle', 'Mopsy', 'Bean'],
      H: 0.23,
      L: 0.53,
      R: 1.06,
      hs: 1.05,
      sn: 0.88,
      cheek: 1.12,
      tf: 1.6,
      ct: 'silky',
      wave: 0.14,
      fur: 1.3,
      ft: {
        chest: 1.5,
        tail: 1.6,
        cheek: 1.25,
      },
      c: '#fffaf2',
      eye: '#5aa7ea',
      paint(c, p, n, q, w) {
        const G = '#8b8f9c';
        const m = noise(p.x * 3.4 + 3, p.y * 4, p.z * 4.6 + 1);
        mixColor(
          c,
          G,
          w.ear + w.tail + (w.head + w.cheek * 0.5 * smoothstep(-0.2, 0.1, q.y)) * (1 - blazeAmount(q, 0.2)),
        );
        mixColor(c, G, w.body * smoothstep(0.05, 0.13, m) * smoothstep(-0.3, 0.1, n.y));
      },
    },
  });
  for (const k of ['H', 'L', 'R', 'hs', 'sn', 'slim', 'earL', 'ct', 'fur', 'tf', 'ew', 'sw', 'cheek']) {
    if (BREEDS.siamese[k] != null) {
      MORE_BREEDS.siamb[k] = BREEDS.siamese[k];
    }
  }
  Object.assign(BREEDS, MORE_BREEDS);
  Object.assign(BASE_BREEDS, MORE_BREEDS);
  {
    const A = {
      n: 'American Cocker Spaniel',
      ct: 'silky',
      wave: 0.75,
      fur: 1.25,
      sn: 0.8,
      earL: 1.5,
      earY: -0.1,
      dome: 1,
      H: 0.35,
      ft: {
        ear: 1.8,
        chest: 1.6,
        belly: 1.9,
        leg: 1.8,
      },
      eyeB: 1.06,
    };
    Object.assign(BREEDS.cocker, A);
    Object.assign(BASE_BREEDS.cocker, A);
  }
}
