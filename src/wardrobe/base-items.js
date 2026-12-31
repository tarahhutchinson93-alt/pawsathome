/**
 * Wardrobe
 */
import * as THREE from 'three';
import { color, lerp, vec3 } from '../core/helpers.js';
import { HALF_PI, PI, TAU } from '../core/units.js';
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

export let WARDROBE_ITEMS;
export let ITEMS_BY_ID;

export const flowerModel = (c, s) => {
  const g = new THREE.Group();
  const m = matte(c);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566;
    g.add(sphere(s * 0.5, m, Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, 0, 1, 1, 0.5, 10));
  }
  g.add(sphere(s * 0.36, matte('#ffd34d'), 0, 0, s * 0.16, 1, 1, 0.7, 10));
  return g;
};

export const bowModel = (m, s) => {
  const g = new THREE.Group();
  for (const d of [-1, 1]) {
    const l = sphere(s * 0.62, m, d * s * 0.66, 0, 0, 1, 0.78, 0.42, 16);
    l.rotation.z = d * 0.18;
    g.add(l);
  }
  g.add(sphere(s * 0.27, m, 0, 0, s * 0.14));
  return g;
};

export const glassesLenses = (M, mk) => {
  const g = new THREE.Group();
  const y = M.eyes[0].y;
  const z = M.eyes[0].z + M.er * 0.52;
  for (const s of [1, -1]) {
    const l = mk(M.er * 1.46);
    l.position.x = s * M.eyes[0].x * 1.03;
    l.rotation.y = s * 0.12;
    g.add(l);
  }
  const fr = g.children[0].userData.f;
  const br = cylinder(0.008, 0.008, M.eyes[0].x * 2 - M.er * 2.45, fr, 0, 0.012, 0.014, 8);
  br.rotation.z = HALF_PI;
  g.add(br);
  for (const s of [1, -1]) {
    const t = cylinder(0.007, 0.007, M.hs * 0.95, fr, s * (M.eyes[0].x + M.er * 1.5), 0.01, -M.hs * 0.45, 8);
    t.rotation.set(HALF_PI, 0, -s * 0.13);
    g.add(t);
  }
  g.position.set(0, y, z);
  return ['head', g];
};

export // top-of-head seat
const backSeat = (M, x = 0, z = -0.05) => M.surf(M.hq(x, 3, z), [0, -1, 0]);

export const defineItem = (id, slot, n, price, cols, make) => ({
  id,
  slot,
  n,
  price,
  cols,
  make,
});

export const WARDROBE_SLOTS = [
  ['hat', 'Hats'],
  ['face', 'Eyes'],
  ['neck', 'Neck'],
  ['body', 'Tops'],
  ['feet', 'Socks'],
  ['back', 'Back'],
];

export const clothLayer = (kind, pat) => (M, c) => [
  [
    'cloth',
    {
      kind,
      pat,
      c,
    },
  ],
];

export function neckwear(M, f) {
  const g = new THREE.Group();
  f(g, M.neckR + M.fl * 0.45);
  const i = new THREE.Group();
  i.add(g);
  i.position.set(...M.nk);
  i.quaternion.setFromUnitVectors(
    vec3(0, 0, 1),
    M.nd
      .clone()
      .lerp(vec3(0, 0, 1), 0.25)
      .normalize(),
  );
  return [['neck', i]];
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  WARDROBE_ITEMS = [
    defineItem(
      'beanie',
      'hat',
      'Pom-pom beanie',
      0,
      [
        ['#d9534f', '#fff4e2'],
        ['#3f8fa8', '#fff4e2'],
        ['#e8a530', '#fff4e2'],
        ['#a77bc0', '#fff4e2'],
      ],
      (M, c) => {
        const s = M.hs;
        const p = backSeat(M);
        const g = new THREE.Group();
        const d = new THREE.Mesh(new THREE.SphereGeometry(s * 0.62, 28, 14, 0, TAU, 0, 1.6), matte(c[0]));
        d.scale.y = 0.95;
        const rb = torus(s * 0.6, s * 0.11, matte(c[1]));
        rb.rotation.x = HALF_PI;
        g.add(d, rb, sphere(s * 0.2, matte(c[1]), 0, s * 0.68, 0));
        g.position.copy(p).add(vec3(0, -s * 0.14, 0));
        g.rotation.x = -0.1;
        return [['head', g]];
      },
    ),
    defineItem(
      'bow',
      'hat',
      'Big ribbon',
      0,
      [['#f27a9b'], ['#d63d3d'], ['#6fb7d8'], ['#f4c542']],
      (M, c) => {
        const p = backSeat(M, 0.42, 0.1);
        const g = bowModel(matte(c[0]), M.hs * 0.42);
        g.position.copy(p).add(vec3(0, M.hs * 0.12, 0.02));
        g.rotation.set(-0.3, 0.2, -0.45);
        return [['head', g]];
      },
    ),
    defineItem(
      'party',
      'hat',
      'Party hat',
      20,
      [
        ['#4fb3c9', '#ffd34d'],
        ['#f07ba0', '#fff4e2'],
        ['#8e6fc9', '#8fe0c0'],
      ],
      (M, c) => {
        const s = M.hs;
        const p = backSeat(M);
        const g = new THREE.Group();
        const n = 5;
        for (let i = 0; i < n; i++) {
          const a = 1 - i / n;
          const b = 1 - (i + 1) / n;
          g.add(cylinder(s * 0.42 * b, s * 0.42 * a, s * 0.2, matte(c[i % 2]), 0, s * (0.1 + i * 0.2), 0));
        }
        g.add(sphere(s * 0.13, matte('#fff'), 0, s * 1.02, 0));
        g.position.copy(p).add(vec3(0, -s * 0.07, 0));
        g.rotation.x = -0.12;
        return [['head', g]];
      },
    ),
    defineItem(
      'straw',
      'hat',
      'Straw sun hat',
      30,
      [
        ['#e9c77b', '#d9534f'],
        ['#e9c77b', '#3f8fa8'],
        ['#f7ead0', '#f07ba0'],
      ],
      (M, c) => {
        const s = M.hs;
        const p = backSeat(M);
        const g = new THREE.Group();
        const m = matte(c[0]);
        const d = sphere(s * 0.56, m, 0, 0, 0, 1, 0.8, 1);
        g.add(
          d,
          cylinder(s * 0.98, s * 1.05, s * 0.05, m, 0, 0, 0, 36),
          cylinder(s * 0.575, s * 0.59, s * 0.15, matte(c[1]), 0, s * 0.09, 0, 32),
        );
        g.position.copy(p).add(vec3(0, s * 0.02, -0.02));
        g.rotation.x = -0.16;
        return [['head', g]];
      },
    ),
    defineItem(
      'flowers',
      'hat',
      'Flower crown',
      30,
      [
        ['#f78fb0', '#fff', '#ffb65c'],
        ['#9b86e0', '#cfe6ff', '#fff'],
        ['#ff7f6b', '#ffd9c2', '#fff'],
      ],
      (M, c) => {
        const s = M.hs;
        const p = backSeat(M);
        const g = new THREE.Group();
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * TAU;
          const f = flowerModel(c[i % 3], s * 0.17);
          f.position.set(Math.sin(a) * s * 0.62, -s * 0.02, Math.cos(a) * s * 0.55);
          f.rotation.y = a;
          f.rotateX(-0.5);
          g.add(f);
          g.add(
            sphere(
              s * 0.1,
              matte('#7fae5a'),
              Math.sin(a + 0.28) * s * 0.6,
              -s * 0.04,
              Math.cos(a + 0.28) * s * 0.53,
              1,
              0.6,
              1,
              8,
            ),
          );
        }
        g.position.copy(p).add(vec3(0, -s * 0.02, 0.01));
        g.rotation.x = 0.12;
        return [['head', g]];
      },
    ),
    defineItem(
      'frog',
      'hat',
      'Frog hat',
      45,
      [
        ['#7fbf5a', '#f7a8a0'],
        ['#f2a7c3', '#e06a8d'],
        ['#8fc7e8', '#f7a8a0'],
      ],
      (M, c) => {
        const s = M.hs;
        const p = backSeat(M);
        const g = new THREE.Group();
        const m = matte(c[0]);
        const d = new THREE.Mesh(new THREE.SphereGeometry(s * 0.66, 28, 14, 0, TAU, 0, 1.6), m);
        d.scale.y = 0.75;
        g.add(d);
        for (const k of [-1, 1]) {
          g.add(
            sphere(s * 0.2, m, k * s * 0.33, s * 0.5, s * 0.18),
            sphere(s * 0.13, matte('#fff'), k * s * 0.33, s * 0.52, s * 0.29),
            sphere(s * 0.075, matte('#33251d'), k * s * 0.33, s * 0.52, s * 0.39),
            sphere(s * 0.08, matte(c[1]), k * s * 0.42, s * 0.2, s * 0.5, 1, 0.7, 0.5),
          );
        }
        const mo = torus(s * 0.13, s * 0.018, matte('#4a3a2b'), 0, s * 0.25, s * 0.6, Math.PI);
        mo.rotation.z = Math.PI;
        g.add(mo);
        g.position.copy(p).add(vec3(0, -s * 0.12, 0));
        g.rotation.x = -0.1;
        return [['head', g]];
      },
    ),
    defineItem(
      'crown',
      'hat',
      'Little crown',
      80,
      [
        ['#f6c544', '#e0486b'],
        ['#dfe6ee', '#5a9fe0'],
      ],
      (M, c) => {
        const s = M.hs;
        const p = backSeat(M);
        const g = new THREE.Group();
        const m = new THREE.MeshStandardMaterial({
          color: c[0],
          roughness: 0.35,
          metalness: 0.25,
          side: 2,
        });
        const r = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.42, s * 0.37, s * 0.24, 32, 1, true), m);
        g.add(r);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          const k = new THREE.Mesh(new THREE.ConeGeometry(s * 0.15, s * 0.26, 4), m);
          k.position.set(Math.sin(a) * s * 0.42, s * 0.22, Math.cos(a) * s * 0.42);
          k.rotation.y = a;
          k.scale.z = 0.35;
          g.add(
            k,
            sphere(s * 0.06, m, Math.sin(a) * s * 0.44, s * 0.38, Math.cos(a) * s * 0.44),
            sphere(s * 0.055, matte(c[1]), Math.sin(a) * s * 0.42, s * 0.02, Math.cos(a) * s * 0.42),
          );
        }
        g.position.copy(p).add(vec3(0, s * 0.1, 0));
        g.rotation.set(-0.1, 0, 0.1);
        return [['head', g]];
      },
    ),
    defineItem(
      'round',
      'face',
      'Round glasses',
      0,
      [['#6b4327'], ['#d9534f'], ['#d8a63a'], ['#3f8fa8']],
      (M, c) => [
        glassesLenses(M, (r) => {
          const f = matte(c[0]);
          const g = group(
            torus(r * 0.86, 0.0095, f),
            new THREE.Mesh(
              new THREE.CircleGeometry(r * 0.86, 28),
              new THREE.MeshBasicMaterial({
                color: '#dff3ff',
                transparent: true,
                opacity: 0.16,
              }),
            ),
          );
          g.userData.f = f;
          return g;
        }),
      ],
    ),
    defineItem('heart', 'face', 'Heart shades', 35, [['#ea4a72'], ['#8a5fd0'], ['#f08a3c']], (M, c) => [
      glassesLenses(M, (r) => {
        const f = matte(c[0]);
        const h = extrude(heartShape(r * 0.86), 0.008, f);
        h.position.y = 0.006;
        const i = new THREE.Mesh(
          new THREE.ShapeGeometry(heartShape(r * 0.68)),
          new THREE.MeshStandardMaterial({
            color: '#5a2338',
            roughness: 0.15,
          }),
        );
        i.position.set(0, 0.006, 0.014);
        const g = group(
          h,
          i,
          sphere(
            r * 0.1,
            new THREE.MeshBasicMaterial({
              color: '#fff',
            }),
            -r * 0.3,
            r * 0.28,
            0.012,
            1.5,
            1,
            0.4,
            8,
          ),
        );
        g.userData.f = f;
        return g;
      }),
    ]),
    defineItem('star', 'face', 'Star shades', 45, [['#f6b93b'], ['#4fb3c9'], ['#f07ba0']], (M, c) => [
      glassesLenses(M, (r) => {
        const f = matte(c[0]);
        const h = extrude(starShape(r * 1.5), 0.008, f);
        const i = new THREE.Mesh(
          new THREE.ShapeGeometry(starShape(r * 1.22)),
          new THREE.MeshStandardMaterial({
            color: '#33303f',
            roughness: 0.15,
          }),
        );
        i.position.z = 0.014;
        const g = group(h, i);
        g.userData.f = f;
        return g;
      }),
    ]),
    defineItem(
      'bell',
      'neck',
      'Bell collar',
      0,
      [['#d9534f'], ['#3f8fa8'], ['#7a5bb0'], ['#5f9e57']],
      (M, c) =>
        neckwear(M, (g, r) => {
          const t = torus(r + 0.012, 0.019, matte(c[0]));
          g.add(t);
          const b = sphere(
            0.036,
            new THREE.MeshStandardMaterial({
              color: '#f6c544',
              roughness: 0.35,
              metalness: 0.2,
            }),
            0,
            -r - 0.05,
            0.012,
          );
          g.add(b, sphere(0.008, matte('#5c3d1a'), 0, -r - 0.062, 0.045));
        }),
    ),
    defineItem('bowtie', 'neck', 'Bow tie', 0, [['#33425e'], ['#d9534f'], ['#f0a33c'], ['#5f9e57']], (M, c) =>
      neckwear(M, (g, r) => {
        g.add(torus(r + 0.01, 0.013, matte('#fff8ea')));
        const b = bowModel(matte(c[0]), 0.085);
        b.position.set(0, -r - 0.03, 0.03);
        b.rotation.x = -0.35;
        g.add(b);
      }),
    ),
    defineItem(
      'bandana',
      'neck',
      'Bandana',
      15,
      [
        ['#d9534f', '#fff'],
        ['#3f8fa8', '#fff'],
        ['#f2b134', '#8a4b20'],
        ['#27407a', '#d8493f'],
      ],
      (M, c) =>
        neckwear(M, (g, r) => {
          const m = matte(c[0], {
            side: 2,
          });
          const t = torus(r + 0.012, 0.022, m);
          g.add(t);
          const pg = new THREE.BufferGeometry();
          const v = [];
          const ix = [];
          const N = 14;
          for (let i = 0; i <= N; i++) {
            const a = (i / N - 0.5) * 2.5;
            for (let j = 0; j <= 6; j++) {
              const k = j / 6;
              const tip = (1 - Math.abs(i / N - 0.5) * 2) * 0.2 * k;
              v.push(
                Math.sin(a) * (r + 0.024 + k * 0.012),
                -Math.cos(a) * (r + 0.02 + k * 0.012) - tip * 0.75,
                0.005 + tip * 0.55,
              );
            }
          }
          for (let i = 0; i < N; i++) {
            for (let j = 0; j < 6; j++) {
              const a = i * 7 + j;
              ix.push(a, a + 7, a + 1, a + 1, a + 7, a + 8);
            }
          }
          pg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
          pg.setIndex(ix);
          pg.computeVertexNormals();
          g.add(new THREE.Mesh(pg, m));
          for (const [x, k] of [
            [-0.07, 0.035],
            [0, 0.03],
            [0.07, 0.035],
            [-0.035, 0.09],
            [0.035, 0.09],
            [0, 0.14],
          ]) {
            g.add(sphere(0.011, matte(c[1]), x, -r - 0.038 - k * 0.75, 0.024 + k * 0.55, 1, 1, 0.6, 8));
          }
        }),
    ),
    defineItem(
      'scarf',
      'neck',
      'Knit scarf',
      25,
      [
        ['#c9534a', '#fff0d8'],
        ['#5a8f6a', '#fff0d8'],
        ['#6c7fc4', '#ffe08a'],
      ],
      (M, c) =>
        neckwear(M, (g, r) => {
          for (let i = 0; i < 20; i++) {
            const a = (i / 20) * TAU;
            const t = torus(r + 0.02, 0.042, matte(c[i % 4 < 2 ? 0 : 1]), 0, 0, 0, 0.33);
            t.rotation.z = a;
            g.add(t);
          }
          for (let i = 0; i < 6; i++) {
            const b = roundedBox(
              0.085,
              0.05,
              0.035,
              0.012,
              matte(c[i % 2]),
              r * 0.55,
              -r * 0.75 - i * 0.044,
              0.05 + i * 0.006,
            );
            g.add(b);
          }
          g.rotation.x += 0;
        }),
    ),
    defineItem('pearls', 'neck', 'Pearl necklace', 50, [['#fff6ec'], ['#f9c6d4'], ['#bfe0f0']], (M, c) =>
      neckwear(M, (g, r) => {
        const m = new THREE.MeshStandardMaterial({
          color: c[0],
          roughness: 0.25,
        });
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU;
          const k = 0.018 + 0.008 * Math.max(0, -Math.cos(a));
          g.add(sphere(k, m, Math.sin(a) * (r + 0.02), Math.cos(a) * (r + 0.02), 0.01, 1, 1, 1, 10));
        }
      }),
    ),
    defineItem(
      'stripe',
      'body',
      'Stripy sweater',
      0,
      [
        ['#d9534f', '#fff4e2', '#d9534f'],
        ['#33527e', '#fff4e2', '#33527e'],
        ['#f2b134', '#fff4e2', '#c98a14'],
        ['#6fae7a', '#fff4e2', '#4d8a58'],
      ],
      clothLayer('sweater', 'stripe'),
    ),
    defineItem(
      'hearts',
      'body',
      'Heart jumper',
      0,
      [
        ['#f9c3d0', '#e0486b', '#e0486b'],
        ['#fff1dc', '#e0486b', '#c9374f'],
        ['#b9dcec', '#fff', '#4a9fb8'],
      ],
      clothLayer('sweater', 'hearts'),
    ),
    defineItem(
      'cozy',
      'body',
      'Snowy knit',
      30,
      [
        ['#b8372f', '#fff', '#2f6b4a'],
        ['#2f6b4a', '#fff', '#b8372f'],
        ['#3c5f94', '#fff', '#a8d3ec'],
      ],
      clothLayer('sweater', 'snow'),
    ),
    defineItem(
      'overalls',
      'body',
      'Denim overalls',
      35,
      [
        ['#5f8dbb', '#5f8dbb', '#f3cf7a'],
        ['#c98f9f', '#c98f9f', '#fff'],
        ['#8a9a5b', '#8a9a5b', '#f3cf7a'],
      ],
      (M, c) => [
        [
          'cloth',
          {
            kind: 'overalls',
            pat: 'denim',
            c,
          },
        ],
      ],
    ),
    defineItem(
      'gingham',
      'body',
      'Picnic shirt',
      25,
      [
        ['#fff8ec', '#e0645c', '#c9443c'],
        ['#fff8ec', '#6fa9d8', '#3f7fb4'],
        ['#fff8ec', '#8fbf6a', '#5f8f3f'],
      ],
      clothLayer('sweater', 'check'),
    ),
    defineItem(
      'rain',
      'body',
      'Raincoat',
      40,
      [
        ['#f7c83c', '#f7c83c', '#e0a31c'],
        ['#ef8fae', '#ef8fae', '#d1628a'],
        ['#7cc3bd', '#7cc3bd', '#4c9a94'],
      ],
      (M, c) => {
        const o = [
          [
            'cloth',
            {
              kind: 'sweater',
              pat: 'plain',
              c,
            },
          ],
        ];
        const r = M.Rb;
        const h = new THREE.Mesh(
          new THREE.SphereGeometry(r * 1.05, 24, 12, 0, Math.PI * 2, 0, 1.5),
          matte(c[2], {
            side: 2,
          }),
        );
        h.scale.set(1.05, 0.45, 0.8);
        h.position.set(0, M.H + r * 1.25, M.hz - 0.12);
        h.rotation.x = -1.0;
        o.push(['chest', h]);
        return o;
      },
    ),
    defineItem(
      'tutu',
      'body',
      'Ballet tutu',
      50,
      [
        ['#f8a9c4', '#fff', '#fff'],
        ['#c3a6ee', '#fff', '#fff'],
        ['#a5dcd6', '#fff', '#fff'],
      ],
      (M, c) => {
        const o = [
          [
            'cloth',
            {
              kind: 'dress',
              pat: 'dots',
              c,
            },
          ],
        ];
        for (let l = 0; l < 3; l++) {
          const g = new THREE.BufferGeometry();
          const v = [];
          const ix = [];
          const N = 90;
          const A = 2.25;
          const r0 = M.Rb * 1.12 + M.fl * 0.6;
          for (let i = 0; i <= N; i++) {
            const a = (i / N - 0.5) * 2 * A;
            for (let j = 0; j <= 5; j++) {
              const k = j / 5;
              const w = Math.sin(i * 0.9 + l * 2) * 0.022 * k;
              const r = r0 + k * (0.17 - 0.022 * l) + w * 0.5;
              v.push(
                Math.sin(a) * r,
                M.H + 0.01 + Math.cos(a) * r,
                M.rz + 0.19 - l * 0.022 - k * (0.05 + l * 0.035) + w,
              );
            }
          }
          for (let i = 0; i < N; i++) {
            for (let j = 0; j < 5; j++) {
              const a = i * 6 + j;
              ix.push(a, a + 1, a + 6, a + 1, a + 7, a + 6);
            }
          }
          g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
          g.setIndex(ix);
          g.computeVertexNormals();
          o.push([
            'body',
            new THREE.Mesh(
              g,
              matte(color(c[0]).lerp(color('#fff'), l * 0.28), {
                side: 2,
              }),
            ),
          ]);
        }
        const b = bowModel(matte('#fff'), 0.08);
        b.position.set(0, M.H + M.Rb * 1.15 + M.fl + 0.04, M.rz + 0.21);
        b.rotation.x = -1.2;
        o.push(['body', b]);
        return o;
      },
    ),
    defineItem(
      'dino',
      'body',
      'Dino suit',
      70,
      [
        ['#86c06a', '#d9efb0', '#f2a13c'],
        ['#8fb5e8', '#dff0ff', '#f07ba0'],
        ['#c79be0', '#f1dcff', '#f6c544'],
      ],
      (M, c) => {
        const o = [
          [
            'cloth',
            {
              kind: 'suit',
              pat: 'dots',
              c: [c[0], c[1], c[1]],
            },
          ],
        ];
        const m = matte(c[2]);
        for (let i = 0; i < 5; i++) {
          const z = lerp(M.rz - 0.02, M.hz - 0.02, i / 4);
          const p = M.surf([0, M.H + 0.8, z], [0, -1, 0]);
          const s = 0.075 + 0.03 * Math.sin((i / 4) * PI);
          const k = new THREE.Mesh(new THREE.ConeGeometry(s, s * 1.9, 4), m);
          k.scale.x = 0.4;
          k.rotation.y = 0;
          k.position.set(0, p.y + M.fl + s * 0.7, z);
          if (i < 4) {
            o.push([i < 3 ? 'body' : 'chest', k]);
          }
        }
        return o;
      },
    ),
    defineItem(
      'socks',
      'feet',
      'Stripy socks',
      0,
      [
        ['#fff4e2', '#d9534f', '#d9534f'],
        ['#fff4e2', '#3f8fa8', '#3f8fa8'],
        ['#f7d154', '#7a5bb0', '#7a5bb0'],
        ['#f9c3d0', '#fff', '#e0708f'],
      ],
      clothLayer('socks', 'stripe'),
    ),
    defineItem(
      'plainsock',
      'feet',
      'Cozy booties',
      15,
      [
        ['#a9714b', '#a9714b', '#fff4e2'],
        ['#e58aa5', '#e58aa5', '#fff4e2'],
        ['#6d8fc0', '#6d8fc0', '#fff4e2'],
      ],
      clothLayer('socks', 'plain'),
    ),
    defineItem(
      'wellies',
      'feet',
      'Rain boots',
      25,
      [
        ['#f7c83c', '#f7c83c', '#d99a10'],
        ['#d9534f', '#d9534f', '#a8322f'],
        ['#5fa86a', '#5fa86a', '#3c7a47'],
      ],
      clothLayer('socks', 'plain'),
    ),
    defineItem(
      'wings',
      'back',
      'Angel wings',
      60,
      [
        ['#ffffff', '#ffe9b8'],
        ['#ffd3e0', '#fff'],
        ['#cfe6ff', '#fff'],
      ],
      (M, c) => {
        const y = M.H + M.Rb + M.fl + 0.015;
        const g = new THREE.Group();
        for (const s of [-1, 1]) {
          const w = new THREE.Group();
          for (let i = 0; i < 5; i++) {
            const f = sphere(
              0.13 - 0.014 * i,
              matte(i % 2 ? c[1] : c[0]),
              0,
              0.12 - 0.004 * i,
              0,
              0.36,
              1,
              0.16,
              14,
            );
            const h = new THREE.Group();
            h.add(f);
            h.rotation.x = -0.35 - i * 0.34;
            h.position.z = -i * 0.012;
            w.add(h);
          }
          w.position.x = s * 0.05;
          w.rotation.z = -s * 0.6;
          w.userData.flap = s;
          g.add(w);
        }
        g.position.set(0, y, M.hz - 0.12);
        return [['chest', g]];
      },
    ),
    defineItem(
      'pack',
      'back',
      'Tiny backpack',
      40,
      [
        ['#d9734f', '#f6c544'],
        ['#4a9fb8', '#fff4e2'],
        ['#e58aa5', '#fff4e2'],
      ],
      (M, c) => {
        const y = M.H + M.Rb + M.fl + 0.06;
        const g = group(
          roundedBox(0.21, 0.14, 0.22, 0.05, matte(c[0])),
          roundedBox(0.14, 0.05, 0.13, 0.02, matte(c[1]), 0, 0.07, -0.02),
          roundedBox(0.13, 0.08, 0.05, 0.02, matte(c[1]), 0, -0.01, -0.115),
        );
        for (const s of [-1, 1]) {
          const t = torus(M.Rb * 1.06 + M.fl, 0.013, matte(c[1]), 0, -M.Rb * 1 - 0.09, 0.06 * s);
          g.add(t);
        }
        g.position.set(0, y, M.hz - 0.2);
        return [['chest', g]];
      },
    ),
    defineItem(
      'cape',
      'back',
      'Hero cape',
      55,
      [
        ['#d63d3d', '#f6c544'],
        ['#4b5fc0', '#f6c544'],
        ['#39394a', '#c792e8'],
      ],
      (M, c) => {
        const g = new THREE.BufferGeometry();
        const v = [];
        const ix = [];
        const N = 16;
        const K = 10;
        const z0 = M.hz - 0.02;
        const len = M.L + 0.1;
        for (let i = 0; i <= N; i++) {
          const u = (i / N - 0.5) * 2;
          for (let j = 0; j <= K; j++) {
            const k = j / K;
            const a = u * (0.75 + 0.5 * k);
            const r =
              M.Rb * (1.12 + 0.12 * (1 - k) * 0) + M.fl + 0.028 + k * 0.07 + Math.sin(u * 9) * 0.012 * k;
            v.push(Math.sin(a) * r, M.H + 0.03 + Math.cos(a) * r, z0 - k * len);
          }
        }
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < K; j++) {
            const a = i * (K + 1) + j;
            ix.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1);
          }
        }
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        g.setIndex(ix);
        g.computeVertexNormals();
        const st = extrude(starShape(0.075), 0.004, matte(c[1]));
        st.rotation.x = -1.62;
        st.position.set(0, M.H + 0.03 + M.Rb * 1.12 + M.fl + 0.07, -0.02);
        return [
          [
            'body',
            new THREE.Mesh(
              g,
              matte(c[0], {
                side: 2,
              }),
            ),
          ],
          ['body', st],
          ...neckwear(M, (q, r) => q.add(torus(r + 0.012, 0.016, matte(c[1])))),
        ];
      },
    ),
  ];
  ITEMS_BY_ID = Object.fromEntries(WARDROBE_ITEMS.map((i) => [i.id, i]));
}
