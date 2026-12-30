/**
 * More clothes
 */
import * as THREE from 'three';
import { color, vec3 } from '../core/helpers.js';
import { HALF_PI, TAU } from '../core/units.js';
import { matte } from '../engine/materials.js';
import {
  cylinder,
  extrude,
  group,
  heartShape,
  roundedBox,
  sphere,
  starShape,
  torus,
} from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { ITEMS_BY_ID, backSeat, clothLayer, neckwear } from './base-items.js';
import { addItem, glossy } from './party-items.js';

export const backTop = (M, z) => M.surf([0, M.H + 0.9, z], [0, -1, 0]);

export const onSides = (M, mk, z, y = 0.02) =>
  [-1, 1].map((k) => {
    const p = M.surf([k * 0.8, M.H + y, z], [-k, 0, 0]);
    const b = mk(k);
    b.rotation.y = k * HALF_PI;
    b.position.set(p.x + k * (M.fl * 0.95 + 0.006), M.H + y, z);
    return ['body', b];
  });

export const chestBits = (M, mk, n = 3, dy = 0.075, y0 = 0.1) =>
  [...Array(n)].map((_, i) => {
    const y = M.H + y0 - i * dy;
    const p = M.surf([0, y, M.hz + 0.6], [0, 0, -1]);
    const b = mk(i);
    b.position.set(0, y, p.z + M.fl + 0.004);
    return ['chest', b];
  });

export const shirtButton = (c) => () => {
  const b = cylinder(0.018, 0.018, 0.012, matte(c), 0, 0, 0, 14);
  b.rotation.x = HALF_PI;
  return group(b);
};

export const hoodLayer = (M, c) => ITEMS_BY_ID.rain.make(M, [c, c, c]).slice(1);

export const hatDome = (M, c, k = 0.64) => {
  const s = M.hs;
  const d = new THREE.Mesh(new THREE.SphereGeometry(s * k, 28, 14, 0, TAU, 0, 1.6), matte(c));
  d.scale.y = 0.85;
  return d;
};

export const placeOnBack = (M, g, y = -0.12, rx = -0.1) => {
  g.position.copy(backSeat(M)).add(vec3(0, M.hs * y, 0));
  g.rotation.x = rx;
  return [['head', g]];
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  addItem(
    'cowboy',
    'hat',
    'Cowboy hat',
    45,
    [
      ['#a9714b', '#6b3f22'],
      ['#f3e3cc', '#c9443c'],
      ['#33303f', '#f6c544'],
    ],
    (M, c) => {
      const s = M.hs;
      const m = matte(c[0]);
      const g = new THREE.Group();
      const b = cylinder(s * 1.02, s * 1.02, s * 0.05, m, 0, s * 0.02, 0, 40);
      const p = b.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        p.setY(i, p.getY(i) + Math.abs(p.getX(i) / s) ** 2.4 * s * 0.34);
      }
      b.geometry.computeVertexNormals();
      const k = sphere(s * 0.52, m, 0, s * 0.24, 0, 0.92, 0.92, 1.08);
      g.add(b, k, sphere(s * 0.17, matte(c[1]), 0, s * 0.68, s * 0.02, 0.7, 0.3, 1.9, 12));
      const r = torus(s * 0.515, s * 0.045, matte(c[1]), 0, s * 0.1, 0);
      r.rotation.x = HALF_PI;
      r.scale.set(0.93, 1.08, 1);
      g.add(r);
      return placeOnBack(M, g, 0.02, -0.14);
    },
  );
  addItem('chef', 'hat', 'Chef hat', 30, [['#ffffff'], ['#fde7ec'], ['#e7f1f7']], (M, c) => {
    const s = M.hs;
    const m = matte(c[0]);
    const g = group(cylinder(s * 0.46, s * 0.44, s * 0.3, m, 0, s * 0.12, 0, 32));
    for (let i = 0; i < 7; i++) {
      const a = i * 0.898;
      g.add(sphere(s * 0.27, m, Math.cos(a) * s * 0.27, s * 0.46, Math.sin(a) * s * 0.27));
    }
    g.add(sphere(s * 0.33, m, 0, s * 0.52, 0));
    return placeOnBack(M, g, -0.03);
  });
  addItem(
    'trapper',
    'hat',
    'Winter trapper hat',
    40,
    [
      ['#7a5238', '#f3e6d3'],
      ['#c9443c', '#fffaf0'],
      ['#5f6f94', '#fffaf0'],
    ],
    (M, c) => {
      const s = M.hs;
      const f = fabric(c[1]);
      const g = group(hatDome(M, c[0], 0.66));
      const r = torus(s * 0.62, s * 0.14, f);
      r.rotation.x = HALF_PI;
      g.add(r, sphere(s * 0.3, f, 0, s * 0.14, s * 0.52, 1.25, 0.72, 0.4));
      for (const k of [-1, 1]) {
        g.add(
          sphere(s * 0.25, f, k * s * 0.82, -s * 0.36, 0.0, 0.42, 1.35, 0.95),
          sphere(s * 0.23, matte(c[0]), k * s * 0.88, -s * 0.34, 0, 0.35, 1.3, 0.85),
        );
      }
      return placeOnBack(M, g, -0.14);
    },
  );
  addItem(
    'mush',
    'hat',
    'Toadstool cap',
    35,
    [
      ['#d9433a', '#fff'],
      ['#e8a530', '#fff'],
      ['#7f9fd0', '#fff'],
    ],
    (M, c) => {
      const s = M.hs;
      const g = new THREE.Group();
      const d = new THREE.Mesh(new THREE.SphereGeometry(s * 0.82, 30, 14, 0, TAU, 0, 1.5), matte(c[0]));
      d.scale.y = 0.68;
      g.add(d, cylinder(s * 0.8, s * 0.62, s * 0.07, matte('#fff4e2'), 0, s * 0.02, 0, 30));
      for (const [a, b, r] of [
        [0, 0.25, 0.16],
        [1.2, 0.8, 0.13],
        [2.6, 0.7, 0.15],
        [3.9, 0.85, 0.12],
        [5.1, 0.65, 0.14],
        [0.6, 1.15, 0.1],
        [4.5, 1.2, 0.1],
      ]) {
        g.add(
          sphere(
            s * r,
            matte(c[1]),
            Math.sin(a) * Math.sin(b) * s * 0.8,
            Math.cos(b) * s * 0.55,
            Math.cos(a) * Math.sin(b) * s * 0.8,
            1,
            0.45,
            1,
            12,
          ),
        );
      }
      return placeOnBack(M, g, -0.02);
    },
  );
  addItem(
    'sailor',
    'hat',
    'Sailor cap',
    25,
    [
      ['#ffffff', '#33527e'],
      ['#f9c3d0', '#ffffff'],
    ],
    (M, c) => {
      const s = M.hs;
      const g = group(
        cylinder(s * 0.62, s * 0.44, s * 0.2, matte(c[0]), 0, s * 0.2, 0, 34),
        sphere(s * 0.6, matte(c[0]), 0, s * 0.29, 0, 1, 0.16, 1),
        cylinder(s * 0.455, s * 0.455, s * 0.12, matte(c[1]), 0, s * 0.07, 0, 34),
      );
      for (const k of [-1, 1]) {
        const r = roundedBox(
          s * 0.1,
          s * 0.34,
          0.008,
          0.003,
          matte(c[1]),
          k * s * 0.08,
          -s * 0.06,
          -s * 0.47,
        );
        r.rotation.z = k * 0.2;
        g.add(r);
      }
      return placeOnBack(M, g, -0.02, -0.12);
    },
  );
  addItem('daisy', 'hat', 'Daisy clip', 10, [['#ffffff'], ['#ffd6e2'], ['#ffe28a']], (M, c) => {
    const g = new THREE.Group();
    const m = matte(c[0]);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698;
      const p = sphere(
        M.hs * 0.12,
        m,
        Math.cos(a) * M.hs * 0.2,
        Math.sin(a) * M.hs * 0.2,
        0,
        1.3,
        0.55,
        0.4,
        10,
      );
      p.rotation.z = a;
      g.add(p);
    }
    g.add(sphere(M.hs * 0.12, matte('#f6b93b'), 0, 0, 0.01, 1, 1, 0.7, 12));
    g.position.copy(backSeat(M, 0.46, 0.12)).add(vec3(0, M.hs * 0.02, 0.02));
    g.rotation.set(-0.55, 0.35, 0);
    return [['head', g]];
  });
  addItem('monocle', 'face', 'Gold monocle', 25, [['#d8a63a'], ['#c9ced6']], (M, c) => {
    const r = M.er * 1.18;
    const m = glossy(c[0], 0.25);
    const g = group(
      torus(r, 0.011, m),
      new THREE.Mesh(
        new THREE.CircleGeometry(r, 28),
        new THREE.MeshBasicMaterial({
          color: '#eaf6ff',
          transparent: true,
          opacity: 0.22,
        }),
      ),
    );
    for (let i = 0; i < 9; i++) {
      g.add(sphere(0.007, m, r * 0.8 + i * 0.006, -r * 0.7 - i * 0.02, -0.004 * i, 1, 1, 1, 6));
    }
    g.position.copy(M.eyes[0]).add(vec3(0, 0, M.er * 0.95));
    g.rotation.y = 0.12;
    return [['head', g]];
  });
  addItem(
    'tie',
    'neck',
    'Smart tie',
    15,
    [
      ['#c9443c', '#f6c544'],
      ['#33527e', '#9fd0ea'],
      ['#5f8f6a', '#fff'],
    ],
    (M, c) =>
      neckwear(M, (g, r) => {
        g.add(torus(r + 0.01, 0.016, matte('#fffaf0')));
        const h = new THREE.Shape();
        h.moveTo(-0.022, 0);
        h.lineTo(0.022, 0);
        h.lineTo(0.045, -0.17);
        h.lineTo(0, -0.225);
        h.lineTo(-0.045, -0.17);
        h.closePath();
        const t = extrude(h, 0.008, matte(c[0]));
        t.position.set(0, -r - 0.045, 0.03);
        t.rotation.x = -0.32;
        t.add(
          roundedBox(0.075, 0.016, 0.012, 0.003, matte(c[1]), 0, -0.1, 0.006),
          roundedBox(0.085, 0.016, 0.012, 0.003, matte(c[1]), 0, -0.14, 0.006),
        );
        g.add(roundedBox(0.05, 0.042, 0.034, 0.012, matte(c[0]), 0, -r - 0.032, 0.03), t);
      }),
  );
  addItem('medal', 'neck', 'Best pet medal', 60, [['#5fa9d8'], ['#d9433a'], ['#7fbf5a']], (M, c) =>
    neckwear(M, (g, r) => {
      g.add(torus(r + 0.012, 0.016, matte(c[0])));
      const m = glossy('#f6c544', 0.25);
      const d = cylinder(0.062, 0.062, 0.014, m, 0, -r - 0.085, 0.035, 28);
      d.rotation.x = 1.2;
      const s = extrude(starShape(0.034), 0.006, matte('#fff4c9'));
      s.position.set(0, -r - 0.083, 0.045);
      s.rotation.x = -0.36;
      g.add(d, s);
    }),
  );
  addItem(
    'hoodie',
    'body',
    'Comfy hoodie',
    30,
    [['#8fa0b8'], ['#e58aa5'], ['#6fae8a'], ['#f2b134']],
    (M, c) => [
      [
        'cloth',
        {
          kind: 'sweater',
          pat: 'plain',
          c: [c[0], c[0], '#fffaf0'],
        },
      ],
      ...hoodLayer(M, c[0]),
      ...onSides(
        M,
        () =>
          roundedBox(
            0.12,
            0.08,
            0.014,
            0.006,
            matte('#' + color(c[0]).lerp(color('#000'), 0.12).getHexString()),
          ),
        -0.05,
        -0.06,
      ),
    ],
  );
  addItem(
    'puffer',
    'body',
    'Puffer vest',
    45,
    [['#d9433a'], ['#33527e'], ['#f2b134'], ['#7a9a5f']],
    (M, c) => {
      const d = '#' + color(c[0]).lerp(color('#000'), 0.13).getHexString();
      const o = [
        [
          'cloth',
          {
            kind: 'dress',
            pat: 'stripe',
            c: [c[0], d, d],
          },
        ],
      ];
      const col = torus(M.neckR + M.fl * 0.5 + 0.03, 0.05, matte(c[0]));
      const i = group(col);
      i.position.set(...M.nk);
      i.quaternion.setFromUnitVectors(
        vec3(0, 0, 1),
        M.nd
          .clone()
          .lerp(vec3(0, 0, 1), 0.4)
          .normalize(),
      );
      i.position.y -= 0.03;
      o.push(['chest', i]);
      return o;
    },
  );
  addItem(
    'tux',
    'body',
    'Little tuxedo',
    55,
    [
      ['#33303f', '#fffaf0'],
      ['#33527e', '#fffaf0'],
      ['#7a2f45', '#fffaf0'],
    ],
    (M, c) => [
      [
        'cloth',
        {
          kind: 'tee',
          pat: 'plain',
          c: [c[0], c[0], c[1]],
        },
      ],
      ...chestBits(M, shirtButton('#f6c544'), 3, 0.07, 0.06),
      ...ITEMS_BY_ID.bowtie.make(M, [c[0]]),
    ],
  );
  addItem(
    'hawaii',
    'body',
    'Holiday shirt',
    25,
    [
      ['#3f9fb8', '#fff4d6', '#f6a13c'],
      ['#f07b5f', '#fff4d6', '#ffd34d'],
      ['#5fae72', '#ffd6e2', '#fff'],
    ],
    clothLayer('tee', 'flowers'),
  );
  addItem(
    'pjs',
    'body',
    'Starry pyjamas',
    40,
    [
      ['#5f6fae', '#ffe28a', '#fffaf0'],
      ['#f3a9bd', '#ffffff', '#fffaf0'],
      ['#8fcfc4', '#ffffff', '#fffaf0'],
    ],
    (M, c) => [
      [
        'cloth',
        {
          kind: 'suit',
          pat: 'stars',
          c,
        },
      ],
      ...chestBits(M, shirtButton('#fffaf0'), 3),
    ],
  );
  addItem('bee', 'body', 'Bumblebee suit', 65, [['#f6c544', '#33303f', '#33303f']], (M, c) => {
    const o = [
      [
        'cloth',
        {
          kind: 'suit',
          pat: 'stripe',
          c,
          sz: 0.62,
        },
      ],
    ];
    const g = new THREE.Group();
    const m = new THREE.MeshLambertMaterial({
      color: '#f2fbff',
      transparent: true,
      opacity: 0.72,
      side: 2,
    });
    for (const s of [-1, 1]) {
      const w = new THREE.Group();
      w.add(
        sphere(0.13, m, 0, 0.13, 0.03, 0.12, 1, 0.62, 14),
        sphere(0.09, m, 0, 0.09, -0.07, 0.12, 1, 0.62, 14),
      );
      w.position.x = s * 0.04;
      w.rotation.z = -s * 0.6;
      w.userData.flap = s;
      g.add(w);
    }
    g.position.set(0, M.H + M.Rb + M.fl, M.hz - 0.16);
    o.push(['chest', g]);
    return o;
  });
  addItem('pumpkin', 'body', 'Pumpkin costume', 60, [['#ee8a32', '#d9702a', '#5f8f4a']], (M, c) => {
    const o = [
      [
        'cloth',
        {
          kind: 'dress',
          pat: 'stripe',
          c: [c[0], c[1], c[2]],
          sz: 0.8,
        },
      ],
    ];
    const R1 = M.Rb * 1.32 + M.fl;
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.52;
      if (Math.abs(a) > 2.2) {
        continue;
      }
      const p = sphere(
        0.1,
        matte(i % 2 ? c[0] : c[1]),
        Math.sin(a) * R1 * 0.92,
        M.H + Math.cos(a) * R1 * 0.92,
        -0.02,
        0.85,
        0.6,
        M.L * 2.1,
        12,
      );
      p.rotation.z = -a;
      g.add(p);
    }
    const l = sphere(0.07, matte(c[2]), 0, M.H + R1 * 1.2, -0.02, 1.4, 0.2, 1, 10);
    g.add(l, cylinder(0.018, 0.026, 0.09, matte(c[2]), 0, M.H + R1 * 1.32, -0.02, 8));
    o.push(['body', g]);
    return o;
  });
  addItem(
    'apron',
    'body',
    'Baking apron',
    20,
    [
      ['#f9c3d0', '#ffffff', '#e0708f'],
      ['#cfe3ee', '#ffffff', '#4a9fb8'],
    ],
    (M, c) => [
      [
        'cloth',
        {
          kind: 'dress',
          pat: 'check',
          c,
        },
      ],
      ...onSides(M, () => extrude(heartShape(0.05), 0.01, matte(c[2])), 0.02),
      ...ITEMS_BY_ID.tutu.make(M, [c[0], '#fff', '#fff']).slice(4),
    ],
  );
  addItem(
    'sneak',
    'feet',
    'Trainers',
    20,
    [
      ['#ffffff', '#ffffff', '#d9433a'],
      ['#33303f', '#33303f', '#f6c544'],
      ['#8fcfc4', '#8fcfc4', '#ffffff'],
    ],
    (M, c) => [
      [
        'cloth',
        {
          kind: 'socks',
          pat: 'plain',
          c,
        },
      ],
      ...['fLp', 'fRp', 'rLt', 'rRt'].map((q) => {
        const b = M.B[q];
        const s = roundedBox(0.135, 0.026, 0.2, 0.01, matte(c[2]), b[0], 0.016, b[2] + 0.03);
        return [q, s];
      }),
    ],
  );
  addItem(
    'warm',
    'feet',
    'Leg warmers',
    15,
    [
      ['#e58aa5', '#f7d154', '#e58aa5'],
      ['#6d8fc0', '#fff4e2', '#6d8fc0'],
      ['#7fae6a', '#fff4e2', '#7fae6a'],
    ],
    clothLayer('socks', 'zigzag'),
  );
  addItem(
    'snail',
    'back',
    'Snail shell',
    50,
    [
      ['#e0a458', '#a9714b'],
      ['#e58aa5', '#a7506c'],
      ['#8fb7c9', '#4f7f96'],
    ],
    (M, c) => {
      const g = new THREE.Group();
      for (let i = 0; i < 22; i++) {
        const t = (i / 21) * 9.2;
        const r = 0.2 - 0.0195 * t;
        const o = sphere(
          0.075 - 0.0055 * t + 0.008,
          matte(i % 4 < 2 ? c[0] : c[1]),
          0,
          0.17 + Math.sin(t) * r,
          Math.cos(t) * r * -1,
          1.35 - t * 0.03,
          1,
          1,
          12,
        );
        g.add(o);
      }
      g.add(sphere(0.1, matte(c[1]), 0, 0.17, 0, 1.15, 1, 1));
      g.position.set(0, M.H + M.Rb + M.fl - 0.02, -0.06);
      return [['body', g]];
    },
  );
  addItem(
    'jet',
    'back',
    'Toy rocket pack',
    70,
    [
      ['#d9433a', '#e6ebf0'],
      ['#5fa9d8', '#fff4e2'],
      ['#f6c544', '#5f6f94'],
    ],
    (M, c) => {
      const g = new THREE.Group();
      for (const s of [-1, 1]) {
        const b = cylinder(0.055, 0.055, 0.22, matte(c[1]), s * 0.07, 0, 0, 18);
        const n = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.09, 18), matte(c[0]));
        n.position.set(s * 0.07, 0.155, 0);
        const f = new THREE.Mesh(
          new THREE.ConeGeometry(0.035, 0.1, 12),
          new THREE.MeshBasicMaterial({
            color: '#ffb13b',
          }),
        );
        f.position.set(s * 0.07, -0.19, 0);
        f.rotation.x = Math.PI;
        g.add(b, n, f, cylinder(0.04, 0.052, 0.05, matte(c[0]), s * 0.07, -0.13, 0, 16));
      }
      g.add(roundedBox(0.12, 0.13, 0.05, 0.015, matte(c[0])));
      g.rotation.x = 1.32;
      const w = group(g);
      w.position.set(0, M.H + M.Rb + M.fl + 0.07, -0.06);
      return [['body', w], ...neckwear(M, (q, r) => q.add(torus(r + 0.012, 0.014, matte(c[0]))))];
    },
  );
  addItem('guitar', 'back', 'Tiny guitar', 45, [['#d9913f'], ['#d9433a'], ['#5fa9d8']], (M, c) => {
    const m = wood(c[0]);
    const g = group(
      sphere(0.1, m, 0, 0, 0, 1, 1, 0.32),
      sphere(0.08, m, 0, 0.11, 0, 1, 1, 0.38),
      cylinder(0.026, 0.026, 0.012, matte('#2b1a12'), 0, 0.05, 0.034, 16),
      roundedBox(0.028, 0.27, 0.022, 0.006, wood('#6b3f22'), 0, 0.3, 0.008),
      roundedBox(0.045, 0.07, 0.022, 0.006, wood('#6b3f22'), 0, 0.46, 0.004),
    );
    g.children[2].rotation.x = HALF_PI;
    g.rotation.set(-1.35, 0, 0.9);
    const w = group(g);
    w.position.set(0.1, M.H + M.Rb + M.fl + 0.05, -0.1);
    return [['body', w]];
  });
}
