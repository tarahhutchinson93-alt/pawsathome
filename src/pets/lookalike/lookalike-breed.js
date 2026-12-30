/**
 * A pet that looks like yours breed id "pic:{json}" carries the whole likeness: body numbers, colors per body part and a pattern
 */
import { clamp, color, noise, smoothstep } from '../../core/helpers.js';
import { FUR_PATTERN_GLSL } from '../../engine/materials.js';
import { isHexColor, scratchColorA, scratchColorB } from '../body/body-builder.js';
import { mixColor, tabby } from '../breeds/base-breeds.js';
import { drawMarkingPresets } from '../breeds/marking-presets.js';
import { spotDistance } from '../breeds/mixed-breeds.js';
import { baseBreedOf } from '../breeds/more-breeds.js';
import { MAX_DABS, NUMBERS_PER_DAB } from '../breeds/painted-markings.js';

export const LOOKALIKE_ZONES = [
  ['c', 'Main fur'],
  ['mm', 'All breed markings'],
  ['back', 'Back'],
  ['belly', 'Belly'],
  ['chest', 'Chest'],
  ['neck', 'Collar ring'],
  ['legs', 'Legs'],
  ['paws', 'Paws'],
  ['tail', 'Tail'],
  ['tip', 'Tail tip'],
  ['head', 'Top of head'],
  ['ears', 'Ears'],
  ['earL', 'Ear, left of photo'],
  ['earR', 'Ear, right of photo'],
  ['mask', 'Face mask'],
  ['cheeks', 'Cheeks'],
  ['brows', 'Eyebrow dots'],
  ['patchL', 'Eye patch, left of photo'],
  ['patchR', 'Eye patch, right of photo'],
  ['muzzle', 'Muzzle'],
  ['blaze', 'Stripe between the eyes'],
  ['eye', 'Eyes'],
  ['eye2', 'Second eye'],
  ['nose', 'Nose'],
  ['nose2', 'Pink spots on the nose'],
  ['smudge', 'Dark smudge under the nose'],
  ['freck', 'Freckles on the muzzle'],
  ['earTip', 'Ear tips'],
  ['streak', 'Pale streaks in the ears'],
  ['half', 'One side of the face'],
];

export const LOOKALIKE_PATTERNS = {
  none: 'Plain',
  stripes: 'Stripes',
  brindle: 'Brindle',
  spots: 'Spots',
  patches: 'Patches',
  merle: 'Merle speckles',
  rosettes: 'Leopard spots',
};

export const LOOKALIKE_PROPORTIONS = {
  H: [0.21, 0.52],
  L: [0.42, 0.8],
  R: [0.82, 1.28],
  hs: [0.86, 1.14],
  sn: [0.35, 1.45],
  sw: [0.82, 1.28],
  cheek: [0.85, 1.25],
  earL: [0.7, 1.5],
  fur: [0.5, 1.95],
  tf: [0.7, 1.8],
};

export const lookalikeBreeds = {};
export const lookalikeId = (s) => 'pic:' + JSON.stringify(s);

export /* only ever keep fields we know, with values in range, so a strange answer can't break a save */
function cleanSpec(o) {
  o = o && typeof o === 'object' ? o : {};
  const k = o.k === 'cat' ? 'cat' : 'dog';
  const s = {
    k,
    base: baseBreedOf(o.base) && baseBreedOf(o.base).k === k ? o.base : k === 'cat' ? 'smoke' : 'lab',
    z: {},
  };
  const n = String(o.n || '')
    .replace(/[^\p{L}\p{N} '’-]/gu, '')
    .trim()
    .slice(0, 30);
  if (n) {
    s.n = n;
  }
  for (const q in LOOKALIKE_PROPORTIONS) {
    if (o[q] != null && isFinite(+o[q])) {
      s[q] = +clamp(+o[q], ...LOOKALIKE_PROPORTIONS[q]).toFixed(3);
    }
  }
  if (k === 'dog') {
    if (['up', 'half', 'flop'].includes(o.ear)) {
      s.ear = o.ear;
    }
    if (['curl', 'plain', 'stub', 'pom'].includes(o.tail)) {
      s.tail = o.tail;
    }
  }
  if (o.curl != null && !o.ct) {
    s.ct = o.curl ? 'curl' : undefined;
  }
  if (Object.hasOwn(FUR_PATTERN_GLSL, o.ct)) {
    s.ct = o.ct;
  }
  if (!s.ct) {
    delete s.ct;
  }
  if (o.own) {
    s.own = 1;
  }
  for (const [q] of LOOKALIKE_ZONES) {
    const v = o.z && o.z[q];
    if (isHexColor(v)) {
      s.z[q] = v.toLowerCase();
    }
  }
  const p = o.pt;
  if (p && Object.hasOwn(LOOKALIKE_PATTERNS, p.t) && p.t !== 'none') {
    s.pt = {
      t: p.t,
      c: isHexColor(p.c) ? p.c.toLowerCase() : '#3b2c27',
    };
    if (isHexColor(p.c2)) {
      s.pt.c2 = p.c2.toLowerCase();
    }
  }
  if (
    Array.isArray(o.d) &&
    Array.isArray(o.dc) &&
    o.d.length &&
    o.d.length % NUMBERS_PER_DAB === 0 &&
    o.d.length <= MAX_DABS * NUMBERS_PER_DAB &&
    o.d.every((v) => Number.isInteger(v) && Math.abs(v) < 4000) &&
    o.dc.length < 13 &&
    o.dc.every(isHexColor)
  ) {
    let ok = true;
    for (let i = 0; i < o.d.length; i += NUMBERS_PER_DAB) {
      if (o.d[i] < 0 || o.d[i] > 7 || o.d[i + 4] < 8 || o.d[i + 5] >= o.dc.length) {
        ok = false;
      }
    }
    if (ok) {
      s.d = [...o.d];
      s.dc = [...o.dc];
    }
  }
  return s;
}

export function lookalikeBreed(id) {
  if (lookalikeBreeds[id]) {
    return lookalikeBreeds[id];
  }
  let s;
  try {
    s = JSON.parse(id.slice(4));
  } catch (e) {
    s = {};
  }
  s = cleanSpec(s);
  const B = baseBreedOf(s.base);
  const z = s.z;
  const cat = s.k === 'cat';
  const D = {
    ...B,
    k: s.k,
    n: s.n || B.n,
    d: 'One of a kind',
    names: B.names,
    pic: s,
  };
  for (const q of ['ear', 'tail', 'ct', ...Object.keys(LOOKALIKE_PROPORTIONS)]) {
    if (s[q] != null) {
      D[q] = s[q];
    }
  }
  if (s.ct) {
    D.curl = s.ct === 'curl' ? 1 : 0;
    if (s.ct !== 'curl') {
      delete D.puff;
    }
    if (s.ct === 'silky' && !B.ft) {
      D.ft = {
        ear: 1.4,
        chest: 1.4,
        belly: 1.4,
        tail: 1.5,
        leg: 1.2,
      };
    }
    if (D.wave == null) {
      D.wave = 0.3;
    }
  }
  if (s.H || s.L) {
    D.H = s.H || B.H || (cat ? 0.37 : 0.4);
    D.L = s.L || B.L || 0.5;
  }
  D.H = D.H || (cat ? 0.37 : 0.4);
  D.L = D.L || 0.5;
  if (z.c) {
    D.c = z.c;
  }
  if (z.eye) {
    D.eye = z.eye;
  }
  if (z.nose) {
    D.nose = z.nose;
  }
  D.nose2 = z.nose2 || (z.nose ? null : B.nose2);
  const pt = s.pt;
  const own = s.own;
  const bp = B.paint;
  const seed = (z.c || '#123456').charCodeAt(3) % 9;
  D.paint = function (c, p, n, q, w) {
    const H = this.H || D.H;
    const L = this.L || D.L;
    const rz = -L / 2;
    const hz = L / 2;
    const up = smoothstep(-0.05, 0.5, n.y);
    const ax = Math.abs(q.x);
    const face = w.head + w.cheek + w.muz;
    if (!own) {
      if (z.mm) {
        scratchColorA.setRGB(0, 0, 0);
        scratchColorB.setRGB(1, 1, 1);
        const m0 = c.clone();
        const a0 = scratchColorA.clone();
        const a1 = scratchColorB.clone();
        bp.call(this, a0, p, n, q, w);
        bp.call(this, a1, p, n, q, w);
        const a = clamp(a1.g - a0.g, 0, 1);
        c.copy(color(z.mm)).multiplyScalar(1 - a);
        c.r += m0.r * a;
        c.g += m0.g * a;
        c.b += m0.b * a;
      } else {
        bp.call(this, c, p, n, q, w);
      }
    }
    if (pt) {
      const b = w.body + w.neck * 0.8 + w.leg * 0.8 + w.tail + w.head * 0.8 + w.ear * 0.7;
      const no = noise(p.x * 6 + seed, p.y * 6.5, p.z * 5.5);
      if (pt.t === 'stripes') {
        tabby(c, p, q, w, pt.c);
      } else if (pt.t === 'brindle') {
        mixColor(
          c,
          pt.c,
          (b + w.cheek * 0.6) *
            smoothstep(
              0.1,
              0.6,
              Math.sin(
                p.z * 58 + Math.sin(p.y * 17 + p.x * 9) * 1.7 + noise(p.x * 14, p.y * 9, p.z * 12) * 4,
              ),
            ) *
            0.8,
        );
      } else if (pt.t === 'spots') {
        mixColor(
          c,
          pt.c,
          (b + (w.cheek + w.muz) * 0.5) *
            smoothstep(0.008, -0.006, spotDistance(p, 0.105, 0.02, 0.042, 0.85)),
        );
      } else if (pt.t === 'rosettes') {
        const r = spotDistance(p, 0.105, 0.02, 0.036, 0.95);
        mixColor(c, pt.c, b * smoothstep(0.01, -0.004, r));
        mixColor(c, pt.c2 || '#b8702f', b * smoothstep(-0.008, -0.02, r) * 0.9);
      } else if (pt.t === 'patches') {
        mixColor(c, pt.c, b * smoothstep(0.07, 0.12, no) * smoothstep(-0.7, -0.1, n.y));
        if (pt.c2) {
          mixColor(c, pt.c2, b * smoothstep(-0.09, -0.15, no) * smoothstep(-0.7, -0.1, n.y));
        }
      } else if (pt.t === 'merle') {
        const m = noise(p.x * 17 + seed, p.y * 16, p.z * 15) + noise(p.x * 7, p.y * 8 + seed, p.z * 7) * 0.7;
        mixColor(c, pt.c, b * smoothstep(0.12, 0.3, m) * 0.85);
        if (pt.c2) {
          mixColor(c, pt.c2, b * smoothstep(-0.18, -0.36, m) * 0.8);
        }
      }
    }
    if (z.back) {
      mixColor(
        c,
        z.back,
        w.body * up * smoothstep(hz + 0.12, hz - 0.05, p.z) + w.neck * smoothstep(0.1, 0.6, -n.z),
      );
    }
    if (z.belly) {
      mixColor(c, z.belly, (w.body + w.neck * 0.6) * smoothstep(0, -0.55, n.y));
    }
    if (z.chest) {
      mixColor(
        c,
        z.chest,
        (w.neck + w.body * 0.85) * smoothstep(0.1, 0.6, n.z) * smoothstep(0.24, 0.1, Math.abs(p.x)),
      );
    }
    if (z.neck) {
      mixColor(c, z.neck, w.neck * 1.05);
    }
    if (z.legs) {
      mixColor(c, z.legs, w.leg * smoothstep(H * 0.8, H * 0.5, p.y) + w.paw);
    }
    if (z.paws) {
      mixColor(c, z.paws, w.paw + w.leg * smoothstep(H * 0.38, H * 0.26, p.y));
    }
    if (z.tail) {
      mixColor(c, z.tail, w.tail);
    }
    if (z.tip) {
      const y = p.y - H;
      const t = cat
        ? smoothstep(0.33, 0.41, y)
        : D.tail === 'curl'
          ? smoothstep(rz - 0.09, rz - 0.01, p.z) * smoothstep(0.15, 0.24, y)
          : D.tail === 'plain'
            ? smoothstep(0.25, 0.32, y)
            : smoothstep(0.08, 0.16, y);
      mixColor(c, z.tip, w.tail * t);
    }
    if (z.head) {
      mixColor(c, z.head, w.head * smoothstep(-0.3, 0.05, q.y));
    }
    if (z.ears) {
      mixColor(c, z.ears, w.ear);
    }
    if (z.earL) {
      mixColor(c, z.earL, w.ear * (q.x < 0 ? 1 : 0));
    }
    if (z.earR) {
      mixColor(c, z.earR, w.ear * (q.x > 0 ? 1 : 0));
    }
    if (z.mask) {
      mixColor(
        c,
        z.mask,
        face * smoothstep(0.75, 0.35, Math.hypot(q.x, q.y + 0.08)) * smoothstep(0.15, 0.5, q.z),
      );
    }
    if (z.cheeks) {
      mixColor(c, z.cheeks, w.cheek * smoothstep(0.2, -0.15, q.y));
    }
    if (z.patchL) {
      mixColor(
        c,
        z.patchL,
        (w.head + w.cheek * 0.6) *
          smoothstep(0.42, 0.3, Math.hypot(q.x + 0.46, (q.y - 0.14) * 0.9)) *
          smoothstep(0, 0.3, q.z),
      );
    }
    if (z.patchR) {
      mixColor(
        c,
        z.patchR,
        (w.head + w.cheek * 0.6) *
          smoothstep(0.42, 0.3, Math.hypot(q.x - 0.46, (q.y - 0.14) * 0.9)) *
          smoothstep(0, 0.3, q.z),
      );
    }
    if (z.brows) {
      mixColor(c, z.brows, w.head * smoothstep(0.13, 0.06, Math.hypot(ax - 0.3, (q.y - 0.47) * 1.2)));
    }
    if (z.muzzle) {
      mixColor(c, z.muzzle, w.muz * 1.1);
    }
    if (z.blaze) {
      mixColor(
        c,
        z.blaze,
        w.head *
          smoothstep(0.16, 0.07, ax - Math.max(0, 0.15 - q.y) * 0.2) *
          smoothstep(0.95, 0.7, q.y) *
          smoothstep(0, 0.3, q.z),
      );
    }
    drawMarkingPresets(z, c, p, n, q, w);
  };
  return (lookalikeBreeds[id] = D);
}
/* same body, new paint: colors can change without growing the mesh again */

export /* same body, new paint: colors can change without growing the mesh again */
const lookalikeBody = (id) => {
  const s = JSON.parse(id.slice(4));
  const o = {
    k: s.k,
    base: s.base,
    z: {},
  };
  for (const q of ['ear', 'tail', 'ct', ...Object.keys(LOOKALIKE_PROPORTIONS)]) {
    if (s[q] != null) {
      o[q] = s[q];
    }
  }
  return lookalikeId(cleanSpec(o));
};
