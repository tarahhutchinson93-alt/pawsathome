/**
 * Dresses
 */
import * as THREE from 'three';
import { CLOTH_PATTERNS, matte } from '../engine/materials.js';
import { canvasTexture } from '../engine/renderer.js';
import { group, roundedBox, sphere, torus } from '../engine/shapes.js';
import { fabric } from '../engine/surface-materials.js';
import { ITEMS_BY_ID, bowModel, flowerModel, neckwear } from './base-items.js';
import { makeMine } from './design-studio.js';
import { backTop, chestBits, onSides, shirtButton } from './everyday-items.js';
import { addItem, glossy } from './party-items.js';

export const skirtTextures = {};

export function skirtTexture(p, a, b, c) {
  const k = p + a + b + c;
  return (
    skirtTextures[k] ||
    (skirtTextures[k] = canvasTexture(
      128,
      128,
      (x) => {
        x.fillStyle = a;
        x.fillRect(0, 0, 128, 128);
        x.fillStyle = b;
        const g = (n, f) => {
          const s = 128 / n;
          for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
              f(((i + (j % 2 ? 0.5 : 0) + 0.25) * s) % 128, (j + 0.5) * s, s);
            }
          }
        };
        if (p === 'dots') {
          g(4, (X, Y, s) => {
            x.beginPath();
            x.arc(X, Y, s * 0.2, 0, 7);
            x.fill();
          });
        }
        if (p === 'check') {
          for (let i = 0; i < 4; i++) {
            x.fillRect(i * 32, 0, 16, 128);
          }
          x.globalAlpha = 0.55;
          for (let i = 0; i < 4; i++) {
            x.fillRect(0, i * 32, 128, 16);
          }
        }
        if (p === 'stripe') {
          for (let i = 0; i < 8; i++) {
            x.fillRect(i * 16, 0, 8, 128);
          }
        }
        if (p === 'flowers') {
          g(3, (X, Y, s) => {
            x.fillStyle = b;
            for (let q = 0; q < 5; q++) {
              x.beginPath();
              x.arc(X + Math.cos(q * 1.257) * s * 0.17, Y + Math.sin(q * 1.257) * s * 0.17, s * 0.12, 0, 7);
              x.fill();
            }
            x.fillStyle = c;
            x.beginPath();
            x.arc(X, Y, s * 0.09, 0, 7);
            x.fill();
          });
        }
        if (p === 'hearts') {
          g(3, (X, Y, s) => {
            x.save();
            x.translate(X, Y);
            x.scale(s * 0.02, s * 0.02);
            x.beginPath();
            x.moveTo(0, 12);
            x.bezierCurveTo(-20, -3, -10, -16, 0, -6);
            x.bezierCurveTo(10, -16, 20, -3, 0, 12);
            x.fill();
            x.restore();
          });
        }
        if (p === 'stars') {
          g(3, (X, Y, s) => {
            x.beginPath();
            for (let q = 0; q < 10; q++) {
              const r = (q % 2 ? 0.09 : 0.2) * s;
              x.lineTo(X + Math.sin(q * 0.628) * r, Y - Math.cos(q * 0.628) * r);
            }
            x.fill();
          });
        }
        if (p === 'plaid') {
          x.globalAlpha = 0.5;
          for (let i = 0; i < 2; i++) {
            x.fillRect(i * 64, 0, 30, 128);
            x.fillRect(0, i * 64, 128, 30);
          }
          x.globalAlpha = 1;
          x.fillStyle = c;
          for (let i = 0; i < 2; i++) {
            x.fillRect(i * 64 + 44, 0, 4, 128);
            x.fillRect(0, i * 64 + 44, 128, 4);
          }
        }
        if (p === 'berry') {
          g(3, (X, Y, s) => {
            x.fillStyle = b;
            x.beginPath();
            x.moveTo(X, Y + s * 0.24);
            x.bezierCurveTo(X - s * 0.3, Y - s * 0.05, X - s * 0.12, Y - s * 0.2, X, Y - s * 0.12);
            x.bezierCurveTo(X + s * 0.12, Y - s * 0.2, X + s * 0.3, Y - s * 0.05, X, Y + s * 0.24);
            x.fill();
            x.fillStyle = c;
            x.beginPath();
            x.ellipse(X, Y - s * 0.16, s * 0.13, s * 0.05, 0, 0, 7);
            x.fill();
          });
        }
      },
      6,
      1.4,
    ))
  );
}
/* one ruffled ring of cloth from the waist back over the hips */

export /* one ruffled ring of cloth from the waist back over the hips */
function skirtModel(M, o) {
  const g = new THREE.BufferGeometry();
  const h = new THREE.BufferGeometry();
  const v = [];
  const uv = [];
  const ix = [];
  const hv = [];
  const hi = [];
  const N = 108;
  const J = 8;
  const A = o.leapArc || 2.3;
  const r0 = M.Rb * 1.12 + M.fl * 0.62 + (o.in || 0);
  const z0 = M.rz + 0.2 - (o.off || 0);
  const y0 = M.H + 0.01;
  const P = (i, k, e = 0) => {
    const a = (i / N - 0.5) * 2 * A;
    const w = Math.sin(i * (o.fr || 0.8) + (o.ph || 0)) * (o.am ?? 0.022) * k ** 1.3;
    const r = r0 + k * o.fl + w * 0.7 + e;
    const dr = (o.dr || 0) * k * k * Math.abs(Math.sin(a)) ** 1.4;
    return [Math.sin(a) * r, y0 + Math.cos(a) * r - dr, z0 - k * o.ln + w * 0.6];
  };
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= J; j++) {
      v.push(...P(i, j / J));
      uv.push(i / N, 1 - j / J);
    }
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < J; j++) {
      const a = i * (J + 1) + j;
      ix.push(a, a + 1, a + J + 1, a + 1, a + J + 2, a + J + 1);
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  for (let i = 0; i <= N; i++) {
    hv.push(...P(i, 0.88, 0.005), ...P(i, 1.02, 0.005));
  }
  for (let i = 0; i < N; i++) {
    const a = i * 2;
    hi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  h.setAttribute('position', new THREE.Float32BufferAttribute(hv, 3));
  h.setIndex(hi);
  h.computeVertexNormals();
  const m =
    o.pat && o.pat !== 'plain'
      ? matte('#fff', {
          map: skirtTexture(o.pat, o.c[0], o.c[1], o.c[2]),
          side: 2,
        })
      : matte(o.c[0], {
          side: 2,
        });
  return [
    ['body', new THREE.Mesh(g, m)],
    [
      'body',
      new THREE.Mesh(
        h,
        matte(o.c[2], {
          side: 2,
        }),
      ),
    ],
  ];
}

export const waistband = (M, c, k = 1) => {
  const r = M.Rb * 1.13 + M.fl * 0.7;
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.017 * k, 8, 44, 4.6), matte(c));
  t.rotation.z = -2.3 + Math.PI / 2;
  t.position.set(0, M.H + 0.01, M.rz + 0.205);
  return ['body', t];
};

export const backBow = (M, c, s = 0.1, z = 0.2) => {
  const b = bowModel(matte(c), s);
  b.position.set(0, M.H + M.Rb * 1.13 + M.fl + 0.045, M.rz + z);
  b.rotation.x = -1.1;
  return ['body', b];
};

export const collarR = (M, c1, c2) =>
  makeMine(M, 0, {
    d: {
      kind: 'dress',
      pat: 'plain',
      sz: 1,
      c: [c1, c1, c2],
      ex: ['ruffle'],
    },
  }).slice(1);

export const addGown = (id, n, p, cols, make) => {
  addItem(id, 'body', n, p, cols, make);
  ITEMS_BY_ID[id].gown = 1;
};

export const gownBodice = (pat, c, sz) => [
  'cloth',
  {
    kind: 'dress',
    pat,
    c,
    sz: sz || 1,
  },
];

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  addGown(
    'sundress',
    'Daisy sundress',
    20,
    [
      ['#fff4d6', '#ffffff', '#f6b93b'],
      ['#cfe3f4', '#ffffff', '#f6b93b'],
      ['#f9c3d0', '#ffffff', '#f6b93b'],
    ],
    (M, c) => [
      gownBodice('flowers', [c[0], c[1], c[2]]),
      ...skirtModel(M, {
        c,
        pat: 'flowers',
        fl: 0.13,
        ln: 0.2,
        dr: 0.05,
      }),
      waistband(M, c[2]),
    ],
  );
  addGown(
    'polka',
    'Polka dot swing dress',
    30,
    [
      ['#d9433a', '#ffffff', '#ffffff'],
      ['#33527e', '#ffffff', '#f27a9b'],
      ['#2f7f74', '#fff4d6', '#fff4d6'],
    ],
    (M, c) => [
      gownBodice('dots', c),
      ...skirtModel(M, {
        c,
        pat: 'dots',
        fl: 0.19,
        ln: 0.2,
        dr: 0.03,
        am: 0.03,
        fr: 0.62,
      }),
      ...skirtModel(M, {
        c: [c[2], c[2], c[2]],
        fl: 0.15,
        ln: 0.21,
        dr: 0.04,
        am: 0.035,
        fr: 0.9,
        in: -0.012,
      }),
      waistband(M, c[2]),
      backBow(M, c[2]),
    ],
  );
  addGown(
    'princess',
    'Princess gown',
    75,
    [
      ['#f3a9c6', '#fff0f6', '#f6c544'],
      ['#9fc4ee', '#f2f8ff', '#e6ecf5'],
      ['#c3a6ee', '#f7f0ff', '#f6c544'],
    ],
    (M, c) => {
      const o = [gownBodice('stars', [c[0], c[1], c[2]], 1.5)];
      for (let i = 0; i < 3; i++) {
        o.push(
          ...skirtModel(M, {
            c: [i % 2 ? c[1] : c[0], c[1], c[2]],
            fl: 0.1 + 0.055 * i,
            ln: 0.12 + 0.1 * i,
            dr: 0.05 + 0.04 * i,
            am: 0.026,
            fr: 0.75,
            ph: i * 2,
            in: -0.006 * i,
          }),
        );
      }
      o.push(waistband(M, c[2], 1.2), ...collarR(M, c[1], c[2]), backBow(M, c[2], 0.12));
      return o;
    },
  );
  addGown(
    'picnicd',
    'Picnic dress',
    25,
    [
      ['#fff8ec', '#e0645c', '#c9443c'],
      ['#fff8ec', '#6fa9d8', '#3f7fb4'],
      ['#fff8ec', '#f2b84b', '#d98e1c'],
    ],
    (M, c) => [
      gownBodice('check', c),
      ...skirtModel(M, {
        c,
        pat: 'check',
        fl: 0.14,
        ln: 0.2,
        dr: 0.05,
      }),
      waistband(M, c[2]),
      backBow(M, c[2], 0.09),
    ],
  );
  addGown(
    'berryd',
    'Strawberry dress',
    35,
    [
      ['#ffe3e8', '#e0483c', '#5f9e4b'],
      ['#fff6dc', '#e0483c', '#5f9e4b'],
    ],
    (M, c) => [
      gownBodice('berry', c),
      ...skirtModel(M, {
        c,
        pat: 'berry',
        fl: 0.15,
        ln: 0.21,
        dr: 0.04,
        am: 0.028,
      }),
      waistband(M, c[1]),
      ...collarR(M, '#ffffff', c[1]),
    ],
  );
  addGown(
    'velvet',
    'Winter velvet dress',
    45,
    [
      ['#a8322f', '#8f2826', '#ffffff'],
      ['#2f5f4a', '#274f3e', '#ffffff'],
      ['#33426e', '#2a375c', '#ffffff'],
    ],
    (M, c) => {
      const o = [
        gownBodice('plain', c),
        ...skirtModel(M, {
          c,
          fl: 0.13,
          ln: 0.23,
          dr: 0.07,
          am: 0.02,
        }),
      ];
      const f = fabric('#ffffff');
      for (let i = 0; i < 34; i++) {
        const a = (i / 33 - 0.5) * 4.5;
        const r = M.Rb * 1.12 + M.fl * 0.62 + 0.135;
        const s = sphere(
          0.032,
          f,
          Math.sin(a) * r,
          M.H + 0.01 + Math.cos(a) * r - 0.07 * Math.abs(Math.sin(a)) ** 1.4,
          M.rz - 0.03,
          1,
          1,
          1,
          8,
        );
        o.push(['body', s]);
      }
      const n = neckwear(M, (g, r) => {
        for (let i = 0; i < 20; i++) {
          const a = i * 0.314;
          g.add(sphere(0.034, f, Math.sin(a) * (r + 0.03), Math.cos(a) * (r + 0.03), 0, 1, 1, 1, 8));
        }
      });
      return [...o, ...n, waistband(M, '#f6c544')];
    },
  );
  addGown(
    'petal',
    'Flower fairy dress',
    55,
    [
      ['#f27a9b', '#f9b3c6', '#7fbf5a'],
      ['#8e79cf', '#bfb0ea', '#7fbf5a'],
      ['#f6a13c', '#ffd08a', '#7fbf5a'],
    ],
    (M, c) => {
      const o = [gownBodice('leaf' in CLOTH_PATTERNS ? 'leaf' : 'plain', [c[2], c[2], c[1]])];
      const R0 = M.Rb * 1.12 + M.fl * 0.62;
      for (let l = 0; l < 2; l++) {
        for (let i = 0; i < 9; i++) {
          const a = (i + (l ? 0.5 : 0) - 4) * 0.54;
          if (Math.abs(a) > 2.3) {
            continue;
          }
          const p = sphere(0.075, matte(c[l]), 0, 0, 0, 1, 0.16, 2.1, 14);
          const h = group(p);
          p.position.set(0, 0.0, -0.12);
          h.position.set(
            Math.sin(a) * (R0 + 0.01),
            M.H + 0.01 + Math.cos(a) * (R0 + 0.01),
            M.rz + 0.17 - l * 0.025,
          );
          h.rotation.set(0.62 - l * 0.18, 0, -a, 'ZXY');
          o.push(['body', h]);
        }
      }
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.5;
        const f = flowerModel(c[1], 0.038);
        f.position.set(Math.sin(a) * (R0 + 0.03), M.H + Math.cos(a) * (R0 + 0.03), M.rz + 0.215);
        f.rotation.set(-1.1, 0, -a);
        o.push(['body', f]);
      }
      return o;
    },
  );
  addGown(
    'denimd',
    'Denim pinafore',
    30,
    [
      ['#5f8dbb', '#5f8dbb', '#f3cf7a'],
      ['#7f9f8a', '#7f9f8a', '#fff4d6'],
      ['#c98f9f', '#c98f9f', '#ffffff'],
    ],
    (M, c) => [
      gownBodice('denim', c),
      ...skirtModel(M, {
        c: [c[0], c[1], c[2]],
        fl: 0.12,
        ln: 0.19,
        dr: 0.05,
        am: 0.012,
      }),
      ...onSides(M, () => roundedBox(0.1, 0.08, 0.014, 0.006, matte(c[0])), -0.02, -0.02),
      ...chestBits(M, shirtButton(c[2]), 2, 0.08, 0.06),
    ],
  );
  addGown(
    'sailord',
    'Sailor dress',
    40,
    [
      ['#ffffff', '#33527e', '#33527e'],
      ['#33527e', '#ffffff', '#ffffff'],
      ['#f9c3d0', '#ffffff', '#e0708f'],
    ],
    (M, c) => [
      gownBodice('plain', c),
      ...skirtModel(M, {
        c: [c[0], c[1], c[2]],
        fl: 0.13,
        ln: 0.2,
        dr: 0.05,
        am: 0.03,
        fr: 1.2,
      }),
      ...neckwear(M, (g, r) => {
        const m = matte(c[1]);
        g.add(torus(r + 0.015, 0.022, m));
        const b = bowModel(matte('#d9433a'), 0.06);
        b.position.set(0, -r - 0.03, 0.035);
        b.rotation.x = -0.35;
        g.add(b);
      }),
      (() => {
        const p = backTop(M, M.hz - 0.12);
        const q = roundedBox(0.2, 0.012, 0.17, 0.005, matte(c[1]));
        q.position.set(0, p.y + M.fl + 0.012, M.hz - 0.14);
        return ['chest', q];
      })(),
    ],
  );
  addGown(
    'ball',
    'Sparkle ball gown',
    90,
    [
      ['#5a4b9c', '#8f7fd8', '#f6e28a'],
      ['#1f6f78', '#5fc0c4', '#ffffff'],
      ['#a83a6c', '#ef8fb8', '#ffe9b8'],
    ],
    (M, c) => {
      const o = [gownBodice('stars', [c[0], c[2], c[2]], 1.7)];
      for (let i = 0; i < 4; i++) {
        o.push(
          ...skirtModel(M, {
            c: [i % 2 ? c[1] : c[0], c[1], c[2]],
            pat: i === 3 ? 'stars' : 'plain',
            fl: 0.09 + 0.05 * i,
            ln: 0.1 + 0.085 * i,
            dr: 0.04 + 0.04 * i,
            am: 0.028,
            fr: 0.66,
            ph: i * 1.6,
            in: -0.005 * i,
          }),
        );
      }
      const g = glossy(c[2], 0.2);
      for (let i = 0; i < 9; i++) {
        const a = (i - 4) * 0.36;
        const r = M.Rb * 1.13 + M.fl * 0.7;
        o.push([
          'body',
          sphere(
            0.013,
            g,
            Math.sin(a) * (r + 0.014),
            M.H + 0.01 + Math.cos(a) * (r + 0.014),
            M.rz + 0.205,
            1,
            1,
            1,
            8,
          ),
        ]);
      }
      return o;
    },
  );
  addGown('rainbowd', 'Rainbow tutu dress', 50, [['#fffaf0', '#ffffff', '#f27a9b']], (M, c) => {
    const o = [gownBodice('rainbow', c)];
    ['#e0564c', '#f6a13c', '#f6d95c', '#7fbf5a', '#5fa9d8', '#8e6fc9'].forEach((k, i) =>
      o.push(
        ...skirtModel(M, {
          c: [k, k, k],
          fl: 0.2 - 0.012 * i,
          ln: 0.075 + 0.03 * i,
          am: 0.028,
          fr: 0.9,
          ph: i,
          in: -0.004 * i,
        }),
      ),
    );
    return o;
  });
  addGown(
    'cottage',
    'Cottage prairie dress',
    35,
    [
      ['#e9d9f0', '#8e6fa9', '#ffffff'],
      ['#dfe9cf', '#7a9a5f', '#ffffff'],
      ['#f7e3cd', '#c9785a', '#ffffff'],
    ],
    (M, c) => [
      gownBodice('flowers', [c[0], c[1], c[2]], 1.4),
      ...skirtModel(M, {
        c: [c[0], c[1], c[2]],
        pat: 'flowers',
        fl: 0.13,
        ln: 0.27,
        dr: 0.09,
        am: 0.018,
      }),
      waistband(M, c[1]),
      ...collarR(M, c[2], c[1]),
      ...chestBits(M, shirtButton(c[2]), 3, 0.07, 0.06),
    ],
  );
  ITEMS_BY_ID.tutu.gown = 1;
}
