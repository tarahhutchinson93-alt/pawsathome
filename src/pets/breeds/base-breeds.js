/**
 * Breeds: shape numbers plus a coat painter paint(p,n,q,w): p bind position, n normal, q head-space position, w weight per body part
 */
import { clamp, color, noise, smoothstep } from '../../core/helpers.js';
import { HALF_PI } from '../../core/units.js';
import { mixedBreed } from './mixed-breeds.js';
import { lookalikeBreed } from '../lookalike/lookalike-breed.js';

export const mixColor = (c, h, t) => c.lerp(typeof h === 'string' ? color(h) : h, clamp(t, 0, 1));

export const tabby = (c, p, q, w, dark) => {
  const st =
    smoothstep(0.15, 0.6, Math.sin(p.z * 34 + Math.sin(p.y * 14) * 0.8)) * (w.body + w.tail + w.leg * 0.8);
  mixColor(c, dark, st * 0.75);
  mixColor(
    c,
    dark,
    w.head * smoothstep(0.45, 0.6, q.y) * smoothstep(0.2, 0.7, Math.sin(q.x * 15 + HALF_PI)) * 0.8,
  );
  mixColor(
    c,
    dark,
    (w.head + w.cheek) * smoothstep(0.6, 0.8, Math.abs(q.x)) * smoothstep(0.2, 0.8, Math.sin(q.y * 16)) * 0.6,
  );
};

export const BREEDS = new Proxy(
  {
    shiba: {
      k: 'dog',
      n: 'Shiba Inu',
      d: 'Proud, tidy and secretly cuddly',
      names: ['Mochi', 'Kiko', 'Toast'],
      ear: 'up',
      tail: 'curl',
      c: '#e39a52',
      eye: '#5b3217',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#fdf1dc',
          w.muz * smoothstep(0.35, -0.1, n.y) +
            w.cheek * smoothstep(0.15, -0.25, q.y) +
            w.paw * 0.9 +
            (w.body + w.neck) * smoothstep(-0.1, -0.6, n.y) +
            w.neck * smoothstep(0.2, 0.8, n.z) +
            w.tail * smoothstep(0.3, -0.5, n.y) * 0.8,
        );
        mixColor(
          c,
          '#fdf1dc',
          w.head * smoothstep(0.13, 0.05, Math.hypot(Math.abs(q.x) - 0.3, (q.y - 0.5) * 1.3)),
        );
      },
    },
    lab: {
      k: 'dog',
      n: 'Golden Labrador',
      d: 'Happy about absolutely everything',
      names: ['Biscuit', 'Honey', 'Sunny'],
      ear: 'flop',
      tail: 'plain',
      c: '#ecc585',
      eye: '#4a2a14',
      sn: 1.12,
      paint(c, p, n, q, w) {
        mixColor(c, '#fbe9c8', w.muz * 0.5 + w.body * smoothstep(0, -0.8, n.y) * 0.8 + w.paw * 0.5);
        mixColor(c, '#d9a45e', w.ear * 0.8);
      },
    },
    beagle: {
      k: 'dog',
      n: 'Beagle',
      d: 'Follows every smell to the snack jar',
      names: ['Peanut', 'Scout', 'Waffles'],
      ear: 'flop',
      earL: 1.2,
      tail: 'plain',
      c: '#fdf8ee',
      eye: '#54301a',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#c67f45',
          (w.head + w.cheek + w.ear) *
            smoothstep(0.12, 0.24, Math.abs(q.x) + (q.y < -0.2 ? -0.1 : 0) + Math.max(0, q.y - 0.6) * 0.4),
        );
        mixColor(c, '#b06a35', w.ear);
        const s = smoothstep(0.25, 0.45, p.y * 1.6 - 0.46 + noise(p.z * 7, p.x * 5, 2) * 0.12);
        mixColor(
          c,
          '#3b2c27',
          w.body * s * smoothstep(0.3, 0.18, p.z) + w.tail * smoothstep(-0.66, -0.56, p.z),
        );
        mixColor(c, '#c67f45', w.neck * smoothstep(-0.2, 0.3, -n.z) * 0.95);
      },
    },
    corgi: {
      k: 'dog',
      n: 'Corgi',
      d: 'Short legs, big opinions',
      names: ['Pudding', 'Butter', 'Noodle'],
      ear: 'up',
      earL: 1.25,
      tail: 'stub',
      H: 0.27,
      L: 0.62,
      c: '#e29550',
      eye: '#4d2b15',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#fffaf0',
          w.muz +
            w.leg * 0.85 +
            w.paw +
            w.neck * smoothstep(-0.5, 0.3, n.z) +
            w.body * smoothstep(0.1, -0.4, n.y),
        );
        mixColor(
          c,
          '#fffaf0',
          w.head *
            smoothstep(0.16, 0.06, Math.abs(q.x) - Math.max(0, 0.2 - q.y) * 0.2) *
            smoothstep(0.95, 0.7, q.y),
        );
      },
    },
    husky: {
      k: 'dog',
      n: 'Husky',
      d: 'Talks back, then flops over',
      names: ['Kodi', 'Blue', 'Misty'],
      ear: 'up',
      tail: 'curl',
      tf: 1.35,
      H: 0.44,
      c: '#76808f',
      eye: '#69b7ea',
      fur: 1.2,
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#fbfcff',
          w.muz +
            w.cheek * smoothstep(0.5, 0.1, q.y) +
            w.leg * 0.85 +
            w.paw +
            (w.body + w.neck) * smoothstep(0.15, -0.35, n.y) +
            w.neck * smoothstep(0, 0.5, n.z) +
            w.tail * smoothstep(0.2, -0.4, n.y),
        );
        mixColor(
          c,
          '#fbfcff',
          w.head * smoothstep(0.17, 0.08, Math.hypot(Math.abs(q.x) - 0.33, (q.y - 0.36) * 0.8)),
        );
        mixColor(c, '#fbfcff', w.head * smoothstep(0.25, 0.1, q.y));
      },
    },
    poodle: {
      k: 'dog',
      n: 'Toy Poodle',
      d: 'Pure fluff with a fancy walk',
      names: ['Cocoa', 'Coco', 'Pompom'],
      ear: 'flop',
      tail: 'pom',
      c: '#c9855a',
      eye: '#3a2114',
      fur: 1.7,
      curl: 1,
      sw: 0.92,
      puff: 1,
      paint(c, p, n, q, w) {
        mixColor(c, '#dfa27a', w.muz * 0.6 + w.paw * 0.5);
        mixColor(c, '#b87449', w.ear * 0.7);
      },
    },
    ginger: {
      k: 'cat',
      n: 'Ginger Tabby',
      d: 'Purrs like a tiny tractor',
      names: ['Pumpkin', 'Marmalade', 'Nacho'],
      c: '#eda358',
      eye: '#9fc24a',
      paint(c, p, n, q, w) {
        tabby(c, p, q, w, '#c56a28');
        mixColor(
          c,
          '#fff1dc',
          w.muz +
            w.paw * 0.9 +
            (w.body + w.neck) * smoothstep(-0.1, -0.7, n.y) +
            w.cheek * smoothstep(-0.2, -0.5, q.y),
        );
      },
    },
    tuxedo: {
      k: 'cat',
      n: 'Tuxedo Cat',
      d: 'Always dressed for dinner',
      names: ['Domino', 'Oreo', 'Mittens'],
      c: '#36343c',
      eye: '#e3c33c',
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#fffdf8',
          w.muz +
            w.paw +
            w.leg * smoothstep(0.16, 0.1, p.y) +
            (w.body + w.neck) * smoothstep(-0.05, -0.5, n.y) +
            w.neck * smoothstep(0.2, 0.6, n.z),
        );
        mixColor(
          c,
          '#fffdf8',
          w.head *
            smoothstep(0.14, 0.05, Math.abs(q.x) + Math.max(0, q.y) * 0.25) *
            smoothstep(0.6, 0.3, q.y),
        );
      },
    },
    calico: {
      k: 'cat',
      n: 'Calico',
      d: 'Three colors, nine moods',
      names: ['Patches', 'Clover', 'Sushi'],
      c: '#fffaf2',
      eye: '#8fbf5a',
      paint(c, p, n, q, w) {
        const b = w.body + w.tail + w.head + w.ear + w.leg * 0.3;
        const m = noise(p.x * 6 + 1, p.y * 7, p.z * 6);
        mixColor(c, '#ea9a4e', b * smoothstep(0.06, 0.13, m) * smoothstep(-0.6, 0, n.y));
        mixColor(c, '#3d3533', b * smoothstep(-0.08, -0.16, m) * smoothstep(-0.6, 0, n.y));
        mixColor(c, '#ea9a4e', (w.head + w.ear) * smoothstep(0.12, 0.24, q.x) * smoothstep(-0.05, 0.12, q.y));
        mixColor(
          c,
          '#3d3533',
          (w.head + w.ear) * smoothstep(-0.2, -0.32, q.x) * smoothstep(-0.02, 0.14, q.y),
        );
        mixColor(c, '#fffaf2', w.muz);
      },
    },
    siamese: {
      k: 'cat',
      n: 'Siamese',
      d: 'Has a lot to tell you',
      names: ['Luna', 'Miso', 'Pearl'],
      c: '#f6e8d2',
      eye: '#5fb1ea',
      slim: 0.92,
      paint(c, p, n, q, w) {
        mixColor(
          c,
          '#5c4334',
          w.ear * 0.95 + w.tail * 0.95 + w.paw * 0.95 + w.leg * smoothstep(0.3, 0.08, p.y) * 0.9,
        );
        mixColor(
          c,
          '#6e5140',
          (w.muz + w.head + w.cheek) *
            smoothstep(0.72, 0.25, Math.hypot(q.x, q.y + 0.1)) *
            smoothstep(0.2, 0.6, q.z) *
            0.9,
        );
      },
    },
    smoke: {
      k: 'cat',
      n: 'British Shorthair',
      d: 'A round grey cloud',
      names: ['Dusty', 'Bao', 'Mist'],
      c: '#8b94a6',
      eye: '#eda436',
      hs: 1.05,
      R: 1.12,
      earL: 0.85,
      paint(c, p, n, q, w) {
        mixColor(c, '#a4adbd', w.muz * 0.7 + w.body * smoothstep(0, -0.8, n.y) * 0.6 + w.cheek * 0.3);
      },
    },
    snow: {
      k: 'cat',
      n: 'Snowy Longhair',
      d: 'Fluffy, sleepy, very grand',
      names: ['Snowball', 'Angel', 'Yuki'],
      c: '#fdfaf6',
      eye: '#6dc0d6',
      fur: 1.9,
      tf: 1.7,
      paint(c, p, n, q, w) {
        mixColor(c, '#efe3da', w.tail * 0.5 + w.ear * 0.4);
      },
    },
  },
  {
    get: (t, k) =>
      Object.hasOwn(t, k)
        ? t[k]
        : typeof k === 'string' && k.startsWith('mix:')
          ? mixedBreed(k)
          : typeof k === 'string' && k.startsWith('pic:')
            ? lookalikeBreed(k)
            : undefined,
  },
);
