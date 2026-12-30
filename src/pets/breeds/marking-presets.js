/**
 * One-tap markings
 */
import { clamp, color, lerp, smoothstep } from '../../core/helpers.js';
import { BREEDS, mixColor } from './base-breeds.js';
import { hairGrain, hairStrands, paintFreckles } from './designer-breeds.js';
import { blazeAmount } from './more-breeds.js';
import { lookalikeId } from '../lookalike/lookalike-breed.js';
import { editSpec } from '../lookalike/photo-maker.js';
import { adoption } from '../../state/adoption.js';
import { lookalike } from '../../state/lookalike.js';

export const darkerShade = (s) => {
  const c = color(s.z.c || BREEDS[lookalikeId(s)].c);
  const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return l > 0.12 ? '#26232a' : '#fdf8ee';
};

export const MARKING_PRESETS = [
  [
    'Eye patches',
    (s) => ({
      patchL: darkerShade(s),
      patchR: darkerShade(s),
    }),
  ],
  [
    'One eye patch',
    (s) => ({
      patchL: darkerShade(s),
    }),
  ],
  [
    'Odd eyes',
    (s) => ({
      eye: '#5b3217',
      eye2: '#8cc8f0',
    }),
  ],
  [
    'Freckles',
    (s) => ({
      freck: darkerShade(s),
    }),
  ],
  [
    'Nose smudge',
    (s) => ({
      smudge: darkerShade(s),
    }),
  ],
  [
    'Pink nose spots',
    () => ({
      nose2: '#e7a5a8',
    }),
  ],
  [
    'Dipped ears',
    (s) => ({
      earTip: darkerShade(s),
    }),
  ],
  [
    'Streaky ears',
    (s) => ({
      streak: '#fdf8ee',
      ears: '#26232a',
    }),
  ],
  [
    'Face stripe',
    () => ({
      blaze: '#fdf8ee',
    }),
  ],
  [
    'Half and half face',
    (s) => ({
      half: darkerShade(s),
    }),
  ],
  [
    'White socks',
    () => ({
      paws: '#fdf8ee',
    }),
  ],
  [
    'Bib',
    () => ({
      chest: '#fdf8ee',
    }),
  ],
  [
    'Eyebrow dots',
    () => ({
      brows: '#b5652d',
    }),
  ],
];

export function isPresetOn(s, L) {
  const o = L[1](s);
  return Object.keys(o).every((k) => s.z[k]);
}

export function applyPreset(L) {
  editSpec((s) => {
    const o = L[1](s);
    if (isPresetOn(s, L)) {
      for (const k in o) {
        delete s.z[k];
      }
    } else {
      Object.assign(s.z, o);
    }
    if ('eye2' in o && lookalike.editorPlace === 'adopt') {
      if (s.z.eye2) {
        adoption.colors.eye2 = s.z.eye2;
      } else {
        delete adoption.colors.eye2;
      }
    }
  });
}
/* the extra zones, painted after the older ones */

export /* the extra zones, painted after the older ones */
function drawMarkingPresets(z, c, p, n, q, w) {
  if (z.half) {
    mixColor(
      c,
      z.half,
      (w.head + w.cheek * 0.8 + w.ear) *
        smoothstep(-0.02, 0.06, q.x) *
        (1 - blazeAmount(q, 0.1)) *
        smoothstep(-0.75, -0.2, q.y),
    );
  }
  if (z.earTip) {
    mixColor(c, z.earTip, w.ear * smoothstep(0.3, -0.15, q.y > 0.6 ? 1.25 - q.y : q.y));
  }
  if (z.streak) {
    mixColor(c, z.streak, w.ear * hairStrands(p, q) * 0.75);
  }
  if (z.smudge) {
    mixColor(
      c,
      z.smudge,
      clamp(w.muz * 1.2 + w.cheek * 0.7, 0, 1) *
        smoothstep(0.4, 0.24, Math.hypot(q.x * 1.15, (q.y + 0.5) * 0.9)) *
        smoothstep(0.5, 0.75, q.z) *
        lerp(0.55, 1, smoothstep(-0.6, 0.1, hairGrain(p, 24))),
    );
  }
  if (z.freck) {
    mixColor(
      c,
      z.freck,
      clamp(w.muz + w.cheek * 0.6 + w.head * 0.35 * smoothstep(0.3, 0.6, q.z), 0, 1) * paintFreckles(p, 0.6),
    );
  }
}
