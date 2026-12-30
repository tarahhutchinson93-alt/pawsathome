/**
 * Button-up shirts
 */
import * as THREE from 'three';
import { HALF_PI } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { cylinder, extrude, group, heartShape, roundedBox, starShape, torus } from '../engine/shapes.js';
import { ITEMS_BY_ID, neckwear } from './base-items.js';
import { GARMENT_EXTRAS, GARMENT_PATTERNS, makeMine } from './design-studio.js';
import { skirtModel, waistband } from './dresses.js';
import { onSides } from './everyday-items.js';
import { addItem } from './party-items.js';

export function shirtLayers(M, c, pat, o = {}) {
  const out = [
    [
      'cloth',
      {
        kind: o.k || 'sweater',
        pat,
        c,
        sz: o.sz || 1,
      },
    ],
  ];
  const bc = matte(c[2] || '#fff');
  const cc = matte(o.col || c[0]);
  const ys = [...Array(11)].map((_, i) => M.H + 0.13 - i * 0.034);
  const ps = ys.map((y) => M.surf([0, y, M.hz + 0.7], [0, 0, -1]));
  const v = [];
  const ix = [];
  const e = M.fl * 0.96 + 0.008;
  ps.forEach((p, i) => {
    for (const x of [-0.021, 0.021]) {
      v.push(x, ys[i], p.z + e - Math.abs(x) * 0.12);
    }
    if (i) {
      const a = i * 2;
      ix.push(a - 2, a, a - 1, a - 1, a, a + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  out.push([
    'chest',
    new THREE.Mesh(
      g,
      matte(o.pl || c[0], {
        side: 2,
      }),
    ),
  ]);
  for (let i = 1; i < 10; i += 2) {
    const b = cylinder(0.0125, 0.0125, 0.01, bc, 0, 0, 0, 14);
    const h = group(b);
    const n = Math.atan2(ps[i].z - ps[i - 1].z, ys[i - 1] - ys[i]);
    b.rotation.x = HALF_PI;
    h.rotation.x = n * -0.6;
    h.position.set(0, ys[i], ps[i].z + e + 0.004);
    out.push(['chest', h]);
  }
  out.push(
    ...neckwear(M, (q, r) => {
      const t = torus(r + 0.018, 0.024, cc);
      t.scale.z = 1.25;
      q.add(t);
      for (const s of [-1, 1]) {
        const h = new THREE.Shape();
        h.moveTo(0, 0);
        h.lineTo(s * 0.1, 0.035);
        h.lineTo(s * 0.088, -0.052);
        h.lineTo(s * 0.022, -0.085);
        h.closePath();
        const f = extrude(h, 0.006, cc, 0.003);
        f.position.set(s * 0.006, -r - 0.012, 0.038);
        f.rotation.set(-0.42, 0, s * 0.06);
        q.add(f);
      }
    }),
  );
  if (o.pk !== 0) {
    out.push(
      ...onSides(
        M,
        () =>
          group(
            roundedBox(0.085, 0.075, 0.012, 0.005, matte(o.pl || c[0])),
            roundedBox(0.088, 0.02, 0.016, 0.005, cc, 0, 0.03, 0),
          ),
        M.hz - 0.2,
        0.06,
      ).slice(1),
    );
  }
  return out;
}

export const addShirt = (id, n, p, cols, f) => addItem(id, 'body', n, p, cols, f);

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  addShirt(
    'oxford',
    'Classic button-up',
    15,
    [
      ['#ffffff', '#ffffff', '#c9d3dc'],
      ['#cfe3f4', '#cfe3f4', '#ffffff'],
      ['#f9d3da', '#f9d3da', '#ffffff'],
      ['#33303f', '#33303f', '#e6ebf0'],
    ],
    (M, c) => shirtLayers(M, c, 'plain'),
  );
  addShirt(
    'flannel',
    'Flannel shirt',
    25,
    [
      ['#c9443c', '#5a2422', '#f6e0b0'],
      ['#3f6f9a', '#22405e', '#f0f4f8'],
      ['#5f8a5a', '#30502e', '#f6e0b0'],
      ['#e0a13c', '#8a5a1c', '#fff4d6'],
    ],
    (M, c) =>
      shirtLayers(M, c, 'plaid', {
        pl: c[1],
        col: c[0],
      }),
  );
  addShirt(
    'stripeb',
    'Striped button-up',
    20,
    [
      ['#ffffff', '#6fa9d8', '#ffffff'],
      ['#ffffff', '#e58aa5', '#ffffff'],
      ['#fff4d6', '#7a9a5f', '#ffffff'],
    ],
    (M, c) =>
      shirtLayers(M, c, 'stripe', {
        col: '#ffffff',
        pl: '#ffffff',
        sz: 1.5,
      }),
  );
  addShirt(
    'denimb',
    'Denim shirt',
    25,
    [
      ['#6f94bd', '#6f94bd', '#f3cf7a'],
      ['#3f5472', '#3f5472', '#f3cf7a'],
      ['#8a8f98', '#8a8f98', '#ffffff'],
    ],
    (M, c) => shirtLayers(M, c, 'denim'),
  );
  addShirt(
    'aloha',
    'Tropical button-up',
    30,
    [
      ['#2f8f9f', '#ffd9a0', '#f27a5f'],
      ['#f07b5f', '#fff4d6', '#ffd34d'],
      ['#33527e', '#8fd0c4', '#f6c544'],
    ],
    (M, c) =>
      shirtLayers(M, c, 'flowers', {
        k: 'tee',
        sz: 0.8,
      }),
  );
  addShirt(
    'blouse',
    'Bow-print blouse',
    30,
    [
      ['#fff6f2', '#f27a9b', '#f27a9b'],
      ['#f3ecfb', '#8e79cf', '#8e79cf'],
      ['#fffaf0', '#33303f', '#33303f'],
    ],
    (M, c) => [
      ...shirtLayers(M, c, 'bows', {
        pk: 0,
        col: '#ffffff',
        pl: '#ffffff',
      }),
      ...ITEMS_BY_ID.bowtie.make(M, [c[1]]).map(([b, o]) => [b, o]),
    ],
  );
  addShirt(
    'western',
    'Western shirt',
    35,
    [
      ['#8a3f2a', '#f3e3cc', '#f6e0b0'],
      ['#3f5f8a', '#f3e3cc', '#ffffff'],
      ['#33303f', '#d9433a', '#ffffff'],
    ],
    (M, c) => [
      ...shirtLayers(M, c, 'plain', {
        pl: c[1],
        col: c[1],
      }),
      ...onSides(M, () => extrude(starShape(0.04), 0.008, matte(c[1])), M.hz - 0.36, 0.05),
    ],
  );
  addShirt(
    'jersey',
    'Baseball jersey',
    30,
    [
      ['#ffffff', '#33527e', '#33527e'],
      ['#ffffff', '#c9443c', '#c9443c'],
      ['#f6c544', '#33303f', '#33303f'],
    ],
    (M, c) => [
      ...shirtLayers(M, c, 'stripe', {
        k: 'tee',
        sz: 2.1,
        pk: 0,
        col: c[1],
        pl: '#ffffff',
      }),
      ...onSides(M, () => extrude(heartShape(0.045), 0.008, matte(c[1])), -0.02, 0.05),
    ],
  );
  addShirt(
    'silk',
    'Party satin shirt',
    40,
    [
      ['#7a3f8f', '#7a3f8f', '#f6c544'],
      ['#1f7f78', '#1f7f78', '#f6c544'],
      ['#b5324a', '#b5324a', '#f6c544'],
    ],
    (M, c) => [...shirtLayers(M, c, 'plain')],
  );
  addShirt(
    'dotb',
    'Spotty button-up',
    20,
    [
      ['#33527e', '#ffffff', '#ffffff'],
      ['#f2b84b', '#ffffff', '#ffffff'],
      ['#d9705f', '#fff4d6', '#ffffff'],
    ],
    (M, c) =>
      shirtLayers(M, c, 'dots', {
        sz: 1.6,
        k: 'tee',
      }),
  );
  /* the studio learns the new tricks too */
  GARMENT_PATTERNS.push(['plaid', 'Plaid'], ['bows', 'Bows'], ['berry', 'Strawberries']);
  GARMENT_EXTRAS.splice(1, 0, ['long', 'Long skirt'], ['collar', 'Shirt collar and buttons']);
  {
    const m0 = makeMine;
    const mm = (M, c, w) => {
      const o = m0(M, c, w);
      const d = w.d || {};
      const ex = Array.isArray(d.ex) ? d.ex : [];
      if (d.kind === 'socks') {
        return o;
      }
      const tp = ['dots', 'check', 'stripe', 'flowers', 'hearts', 'stars', 'plaid', 'berry'].includes(d.pat)
        ? d.pat
        : 'plain';
      if (ex.includes('long')) {
        o.push(
          ...skirtModel(M, {
            c: d.c,
            pat: tp,
            fl: 0.14,
            ln: 0.24,
            dr: 0.07,
            am: 0.024,
          }),
          waistband(M, d.c[2]),
        );
      }
      if (ex.includes('collar')) {
        o.push(
          ...shirtLayers(M, d.c, 'plain', {
            pk: 0,
          }).slice(1),
        );
      }
      return o;
    };
    ITEMS_BY_ID.my.make = ITEMS_BY_ID.myf.make = mm;
  }
}
