/**
 * Wild animals smooth bodies lofted along a spine, painted by position. R: rings of [x,y,z,half width,half height]
 */
import * as THREE from 'three';
import { extensible } from '../core/extensible.js';
import { clamp, color, ease, lerp, noise, pick, randomBetween, vec3 } from '../core/helpers.js';
import { HALF_PI, PI } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { cylinder, group, sphere, torus } from '../engine/shapes.js';
import { clock } from '../state/clock.js';

export function loftBody(R, col, seg = 16, n = 30) {
  const cr = (a, b, c, d, t) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const at = (u) => {
    const m = R.length - 1;
    const f = clamp(u * m, 0, m - 1e-6);
    const i = f | 0;
    const t = f - i;
    const g = (j) => R[clamp(j, 0, m)];
    return [0, 1, 2, 3, 4].map((k) => cr(g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k], t));
  };
  const P = [];
  const K = [];
  const I2 = [];
  const q = color('#fff');
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = at(u);
    const b = at(Math.min(1, u + 0.01));
    const c = at(Math.max(0, u - 0.01));
    const T = vec3(b[0] - c[0], b[1] - c[1], b[2] - c[2]).normalize();
    const X = vec3(1, 0, 0).addScaledVector(T, -T.x).normalize();
    const Y = T.clone().cross(X);
    for (let j = 0; j < seg; j++) {
      const w = (j / seg) * 6.28319;
      const cs = Math.cos(w) * Math.max(0.0004, a[3]);
      const sn = Math.sin(w) * Math.max(0.0004, a[4]);
      const p = vec3(a[0], a[1], a[2]).addScaledVector(X, cs).addScaledVector(Y, sn);
      P.push(p.x, p.y, p.z);
      q.set(col(u, Math.sin(w), p, Math.cos(w)));
      K.push(q.r, q.g, q.b);
      if (i < n) {
        const A = i * seg + j;
        const B = i * seg + ((j + 1) % seg);
        I2.push(A, B, A + seg, B, B + seg, A + seg);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  g.setIndex(I2);
  g.computeVertexNormals();
  return new THREE.Mesh(g, getVertexColorMaterial());
}

export let vertexColorMaterial = null;

export const getVertexColorMaterial = () =>
  vertexColorMaterial ||
  (vertexColorMaterial = matte('#fff', {
    vertexColors: true,
    side: 2,
  }));

export const beadEye = (r, x, y, z) => [
  sphere(r, matte('#17100c'), x, y, z, 1, 1, 1, 10),
  sphere(
    r * 0.36,
    new THREE.MeshBasicMaterial({
      color: '#fff',
    }),
    x + Math.sign(x) * r * 0.55,
    y + r * 0.45,
    z + r * 0.62,
    1,
    1,
    1,
    6,
  ),
];

export const simpleLeg = (x, y, z, h, r, m, foot) => {
  const g = group(cylinder(r, r * 0.7, h, m, 0, -h / 2, 0, 8));
  if (foot) {
    g.add(foot);
  }
  g.position.set(x, y, z);
  return g;
};

export const colorJitter = (p, f = 90) => noise(p.x * f, p.y * f, p.z * f);

export /* mallards and ducklings */
function duckModel(c) {
  const M = c === 'm';
  const G = new THREE.Group();
  const b = new THREE.Group();
  const or = matte('#e8792e');
  b.add(
    loftBody(
      [
        [0, 0.165, -0.235, 0.004, 0.003],
        [0, 0.15, -0.2, 0.035, 0.012],
        [0, 0.115, -0.12, 0.082, 0.05],
        [0, 0.092, -0.02, 0.104, 0.074],
        [0, 0.092, 0.07, 0.094, 0.074],
        [0, 0.125, 0.135, 0.06, 0.062],
        [0, 0.19, 0.15, 0.034, 0.036],
        [0, 0.245, 0.155, 0.04, 0.038],
        [0, 0.272, 0.175, 0.045, 0.043],
        [0, 0.268, 0.212, 0.03, 0.03],
        [0, 0.258, 0.228, 0.006, 0.006],
      ],
      (u, s, p) => {
        if (M) {
          if (u > 0.655) {
            return s < -9 ? '#fff' : '#1f6b46';
          }
          if (u > 0.615) {
            return '#f7f5ee';
          }
          if (u > 0.46 && p.z > 0.045) {
            return '#6d3f2a';
          }
          if (u < 0.12) {
            return '#f1eee6';
          }
          if (u < 0.24) {
            return '#23262a';
          }
          return s > 0.35 ? '#9a958c' : '#cbc6bb';
        }
        const d = colorJitter(p, 60) > 0.08;
        if (u > 0.63) {
          return s > 0.55 || (Math.abs(p.y - 0.272) < 0.007 && p.z > 0.17) ? '#6b4a2f' : '#c7a075';
        }
        return d ? '#7a5535' : s > 0 ? '#a67c50' : '#c9a577';
      },
      18,
      40,
    ),
  );
  b.add(
    loftBody(
      [
        [0, 0.262, 0.215, 0.017, 0.013],
        [0, 0.256, 0.245, 0.019, 0.008],
        [0, 0.253, 0.272, 0.021, 0.006],
        [0, 0.252, 0.287, 0.006, 0.003],
      ],
      () => (M ? '#dcb63a' : '#cf8538'),
      10,
      10,
    ),
  );
  for (const s of [-1, 1]) {
    b.add(...beadEye(0.0085, s * 0.037, 0.284, 0.192));
  }
  if (M) {
    for (const s of [-1, 1]) {
      const t = torus(0.016, 0.005, matte('#23262a'), s * 0.012, 0.178, -0.19, 3.6);
      t.rotation.y = HALF_PI;
      b.add(t);
    }
  }
  const w = [];
  for (const s of [-1, 1]) {
    const q = new THREE.Group();
    q.add(
      loftBody(
        [
          [s * 0.004, 0.01, 0.075, 0.008, 0.03],
          [s * 0.022, 0.008, 0.03, 0.014, 0.048],
          [s * 0.026, 0.006, -0.05, 0.012, 0.044],
          [s * 0.016, 0.018, -0.13, 0.006, 0.022],
          [s * 0.004, 0.026, -0.185, 0.002, 0.004],
        ],
        (u, sn) =>
          u > 0.42 && u < 0.6 && sn < 0.1
            ? '#3f63b8'
            : ((u > 0.38 && u < 0.42) || (u > 0.6 && u < 0.64)) && sn < 0.1
              ? '#fff'
              : M
                ? u > 0.7
                  ? '#6e685f'
                  : '#a9a399'
                : u > 0.7
                  ? '#5d4028'
                  : '#8b6440',
        12,
        22,
      ),
    );
    q.position.set(s * 0.082, 0.108, 0.005);
    b.add(q);
    w.push(q);
  }
  G.add(b);
  const L = [];
  for (const s of [-1, 1]) {
    const f = loftBody(
      [
        [0, -0.052, -0.012, 0.006, 0.005],
        [0, -0.056, 0.02, 0.02, 0.004],
        [0, -0.057, 0.042, 0.024, 0.003],
        [0, -0.057, 0.05, 0.012, 0.002],
      ],
      () => '#e8792e',
      8,
      8,
    );
    const l = simpleLeg(s * 0.042, 0.056, -0.005, 0.052, 0.008, or, f);
    G.add(l);
    L.push(l);
  }
  G.userData.w = w;
  G.userData.legs = L;
  G.userData.bob = b;
  return G;
}

export function ducklingModel() {
  const G = new THREE.Group();
  const b = new THREE.Group();
  const Y = '#f8d94f';
  const B = '#7d5b2e';
  b.add(
    loftBody(
      [
        [0, 0.1, -0.125, 0.004, 0.004],
        [0, 0.098, -0.1, 0.03, 0.026],
        [0, 0.085, -0.04, 0.07, 0.062],
        [0, 0.085, 0.03, 0.068, 0.06],
        [0, 0.125, 0.07, 0.04, 0.04],
        [0, 0.17, 0.078, 0.045, 0.044],
        [0, 0.198, 0.09, 0.05, 0.047],
        [0, 0.195, 0.128, 0.034, 0.032],
        [0, 0.188, 0.144, 0.005, 0.005],
      ],
      (u, s, p) => {
        if (s > 0.62 && u < 0.62) {
          return colorJitter(p, 70) > -0.15 ? B : '#b88c3a';
        }
        if (u > 0.66 && s > 0.55 && p.z < 0.115) {
          return B;
        }
        if (u > 0.7 && Math.abs(p.y - 0.203) < 0.006) {
          return B;
        }
        return Y;
      },
      16,
      34,
    ),
  );
  b.add(
    loftBody(
      [
        [0, 0.186, 0.132, 0.014, 0.01],
        [0, 0.182, 0.152, 0.015, 0.006],
        [0, 0.18, 0.168, 0.01, 0.004],
        [0, 0.18, 0.172, 0.003, 0.002],
      ],
      () => '#c98a3c',
      8,
      8,
    ),
  );
  for (const s of [-1, 1]) {
    b.add(...beadEye(0.0095, s * 0.04, 0.208, 0.112));
  }
  const w = [];
  for (const s of [-1, 1]) {
    const q = group(
      loftBody(
        [
          [0, 0.005, 0.025, 0.004, 0.012],
          [s * 0.01, 0, 0, 0.009, 0.024],
          [s * 0.006, 0.004, -0.04, 0.003, 0.006],
        ],
        () => '#e9c23c',
        8,
        10,
      ),
    );
    q.position.set(s * 0.066, 0.09, 0.01);
    b.add(q);
    w.push(q);
  }
  G.add(b);
  const L = [];
  const or = matte('#e0863a');
  for (const s of [-1, 1]) {
    const l = simpleLeg(
      s * 0.028,
      0.036,
      0,
      0.034,
      0.006,
      or,
      loftBody(
        [
          [0, -0.034, -0.008, 0.005, 0.004],
          [0, -0.037, 0.012, 0.013, 0.003],
          [0, -0.037, 0.03, 0.014, 0.002],
        ],
        () => '#e0863a',
        8,
        6,
      ),
    );
    G.add(l);
    L.push(l);
  }
  G.userData.w = w;
  G.userData.legs = L;
  G.userData.bob = b;
  return G;
}
/* a red squirrel: haunches, tufted ears and that tail */

export /* a red squirrel: haunches, tufted ears and that tail */
function squirrelModel() {
  const G = new THREE.Group();
  const b = new THREE.Group();
  const F = '#a9572a';
  const D = '#8a4420';
  const W = '#f5ead8';
  const fm = matte(F);
  b.add(
    loftBody(
      [
        [0, 0.062, -0.098, 0.006, 0.006],
        [0, 0.072, -0.075, 0.05, 0.05],
        [0, 0.088, -0.03, 0.06, 0.062],
        [0, 0.108, 0.025, 0.047, 0.05],
        [0, 0.14, 0.06, 0.034, 0.036],
        [0, 0.17, 0.082, 0.041, 0.04],
        [0, 0.178, 0.112, 0.036, 0.034],
        [0, 0.166, 0.142, 0.019, 0.018],
        [0, 0.162, 0.157, 0.005, 0.005],
      ],
      (u, s, p) => {
        if (u > 0.9) {
          return s < 0.2 ? W : F;
        }
        if (s < -0.35) {
          return W;
        }
        return s > 0.75 ? D : F;
      },
      16,
      36,
    ),
  );
  const t = new THREE.Group();
  t.add(
    loftBody(
      [
        [0, 0, 0.01, 0.012, 0.012],
        [0, 0.01, -0.03, 0.032, 0.026],
        [0, 0.05, -0.066, 0.05, 0.036],
        [0, 0.115, -0.08, 0.06, 0.042],
        [0, 0.18, -0.064, 0.057, 0.042],
        [0, 0.225, -0.034, 0.043, 0.036],
        [0, 0.24, 0.0, 0.022, 0.022],
        [0, 0.232, 0.014, 0.004, 0.004],
      ],
      (u, s, p, c) => {
        const e = Math.abs(c);
        return e > 0.86 ? '#e2a873' : colorJitter(p, 55) > 0.12 ? '#c77a42' : '#a5552a';
      },
      18,
      34,
    ),
  );
  t.position.set(0, 0.062, -0.088);
  b.add(t);
  for (const s of [-1, 1]) {
    b.add(
      loftBody(
        [
          [s * 0.024, 0.196, 0.08, 0.013, 0.008],
          [s * 0.028, 0.211, 0.077, 0.014, 0.006],
          [s * 0.031, 0.223, 0.075, 0.0095, 0.004],
          [s * 0.033, 0.236, 0.073, 0.0015, 0.0015],
        ],
        (u, sn) => (u > 0.62 ? D : sn > 0.2 && u < 0.5 ? '#d99b77' : F),
        8,
        12,
      ),
      sphere(0.0125, matte('#f0dcc2'), s * 0.0285, 0.183, 0.115, 0.5, 1, 1, 10),
      ...beadEye(0.0092, s * 0.0305, 0.183, 0.117),
      sphere(0.044, fm, s * 0.046, 0.066, -0.052, 0.62, 1.02, 1.15, 14),
    );
  }
  b.add(sphere(0.006, matte('#33201a'), 0, 0.165, 0.157, 1.2, 0.8, 1, 8));
  G.add(b);
  const L = [];
  for (const s of [-1, 1]) {
    const h = simpleLeg(
      s * 0.048,
      0.04,
      -0.05,
      0.034,
      0.012,
      fm,
      sphere(0.014, matte(D), 0, -0.032, 0.022, 0.8, 0.55, 2, 8),
    );
    const f = simpleLeg(
      s * 0.026,
      0.086,
      0.04,
      0.078,
      0.0105,
      fm,
      sphere(0.011, matte(D), 0, -0.078, 0.008, 0.9, 0.6, 1.4, 8),
    );
    G.add(h, f);
    L.push(h, f);
  }
  G.userData.legs = L;
  G.userData.tail = t;
  G.userData.bob = b;
  G.scale.setScalar(1.22);
  return G;
}
/* garden birds: robin, bluebird, cardinal, chickadee */

export /* garden birds: robin, bluebird, cardinal, chickadee */
function birdModel() {
  const K = pick([
    ['#6b5b4a', '#c9602f', '#57493c', '#e9dfd0'],
    ['#4a7fc0', '#d98a52', '#3f6fae', '#f3ece0'],
    ['#c8372f', '#c8372f', '#a82a26', '#d0463c'],
    ['#8d95a0', '#efe6d6', '#4c525c', '#f6f0e4'],
  ]);
  const kd = K[0] === '#c8372f' ? 2 : K[0] === '#8d95a0' ? 3 : 0;
  const G = new THREE.Group();
  const b = new THREE.Group();
  b.add(
    loftBody(
      [
        [0, 0.088, -0.185, 0.012, 0.002],
        [0, 0.09, -0.13, 0.017, 0.005],
        [0, 0.092, -0.08, 0.026, 0.02],
        [0, 0.094, -0.03, 0.05, 0.048],
        [0, 0.1, 0.025, 0.054, 0.056],
        [0, 0.132, 0.06, 0.04, 0.04],
        [0, 0.166, 0.07, 0.041, 0.04],
        [0, 0.174, 0.096, 0.033, 0.032],
        [0, 0.168, 0.118, 0.006, 0.006],
      ],
      (u, s, p) => {
        if (u < 0.33) {
          return K[2];
        }
        if (kd === 3 && u > 0.68) {
          return s > 0.35 ? '#23252b' : p.y < 0.152 ? '#23252b' : '#fbf8f1';
        }
        if (kd === 2 && p.z > 0.093 && p.y < 0.182) {
          return '#1f1a1a';
        }
        if (u > 0.45 && s < 0.15 && p.z > -0.0) {
          return u > 0.72 && s > -0.2 ? K[0] : K[1];
        }
        if (s < -0.35) {
          return K[3];
        }
        return u > 0.7 && !kd ? K[2] : K[0];
      },
      16,
      40,
    ),
  );
  if (kd === 2) {
    b.add(
      loftBody(
        [
          [0, 0.195, 0.085, 0.02, 0.014],
          [0, 0.222, 0.062, 0.013, 0.012],
          [0, 0.246, 0.036, 0.004, 0.005],
        ],
        () => K[0],
        10,
        10,
      ),
    );
  }
  const bk = new THREE.Mesh(
    new THREE.ConeGeometry(0.0105, 0.034, 8),
    matte(kd === 2 ? '#e8803a' : kd === 3 ? '#2c2a2c' : '#d9a13c'),
  );
  bk.rotation.x = 1.62;
  bk.position.set(0, 0.167, 0.13);
  b.add(bk);
  for (const s of [-1, 1]) {
    b.add(...beadEye(0.0072, s * 0.03, 0.178, 0.098));
  }
  const w = [];
  for (const s of [-1, 1]) {
    const q = new THREE.Group();
    q.add(
      loftBody(
        [
          [0, 0.012, 0.05, 0.004, 0.014],
          [s * 0.013, 0.006, 0.015, 0.009, 0.034],
          [s * 0.014, 0.002, -0.04, 0.007, 0.03],
          [s * 0.006, 0.004, -0.1, 0.003, 0.012],
          [0, 0.006, -0.135, 0.001, 0.002],
        ],
        (u, sn) => (u > 0.62 ? K[2] : u > 0.4 && u < 0.47 ? '#f3ece0' : K[0]),
        10,
        20,
      ),
    );
    q.position.set(s * 0.046, 0.108, 0.005);
    q.userData.s = s;
    b.add(q);
    w.push(q);
  }
  G.add(b);
  const L = [];
  const m = matte('#6a4a34');
  for (const s of [-1, 1]) {
    const f = new THREE.Group();
    for (const a of [-0.45, 0, 0.45]) {
      const t = cylinder(0.0022, 0.0016, 0.026, m, Math.sin(a) * 0.012, -0.052, Math.cos(a) * 0.012, 5);
      t.rotation.set(HALF_PI, 0, -a);
      f.add(t);
    }
    const l = simpleLeg(s * 0.02, 0.054, 0.005, 0.05, 0.0034, m, f);
    G.add(l);
    L.push(l);
  }
  G.userData.w = w;
  G.userData.legs = L;
  G.userData.bob = b;
  G.scale.setScalar(1.15);
  return G;
}
/* butterflies with real wing outlines, veins and spots */

export /* butterflies with real wing outlines, veins and spots */
const wingTextures = {};

export function wingTexture(k) {
  return (
    wingTextures[k] ||
    (wingTextures[k] = (() => {
      const [a, b, e, sp] = [
        ['#f08a24', '#f9b04a', '#1c1613', '#fff6e6'],
        ['#3f8fe0', '#8fd0ff', '#14203a', '#dff1ff'],
        ['#f7d64a', '#fdeb9a', '#1f1a16', '#4a8fd0'],
        ['#fbf8ee', '#ffffff', '#5a564e', '#5a564e'],
      ][k];
      const c = document.createElement('canvas');
      const x = c.getContext('2d');
      c.width = c.height = 256;
      const F = new Path2D('M4 134C30 70 96 6 204 10C250 14 250 50 224 88C196 126 120 146 4 138z');
      const H = new Path2D(
        k === 2
          ? 'M4 140C70 128 168 126 196 158C214 186 188 212 172 216L170 250L156 222C104 236 34 198 4 146z'
          : 'M4 140C70 128 176 128 200 164C216 206 160 242 116 238C70 232 24 190 4 146z',
      );
      for (const [P, g0] of [
        [H, [70, 175]],
        [F, [90, 80]],
      ]) {
        const g = x.createRadialGradient(g0[0], g0[1], 8, g0[0], g0[1], 150);
        g.addColorStop(0, b);
        g.addColorStop(0.75, a);
        x.fillStyle = g;
        x.fill(P);
        x.save();
        x.clip(P);
        x.strokeStyle = e;
        x.lineWidth = k === 3 ? 7 : 26;
        x.stroke(P);
        x.lineWidth = k === 3 ? 1.5 : 4;
        for (let i = 0; i < 7; i++) {
          const an = P === F ? -1.15 + i * 0.17 : 0.05 + i * 0.2;
          x.beginPath();
          x.moveTo(4, 138);
          x.lineTo(4 + Math.cos(an) * 250, 138 + Math.sin(an) * 250);
          x.stroke();
        }
        x.fillStyle = sp;
        for (let i = 0; i < 9; i++) {
          const an = P === F ? -1.0 + i * 0.125 : 0.12 + i * 0.17;
          const r = P === F ? 212 - i * 3 : 178 - i * 7;
          x.beginPath();
          x.arc(4 + Math.cos(an) * r, 138 + Math.sin(an) * r, k === 3 ? 0 : 4.5, 0, 7);
          x.fill();
        }
        if (k === 3) {
          x.fillStyle = e;
          x.beginPath();
          x.arc(150, 72, 9, 0, 7);
          x.fill();
        }
        x.restore();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    })())
  );
}

export function butterflyModel(k = (Math.random() * 4) | 0) {
  const G = new THREE.Group();
  const w = [];
  const bd = matte('#2b211b');
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.17, 0.17);
    g.translate(0.085, 0.007, 0);
    const m = new THREE.Mesh(
      g,
      new THREE.MeshLambertMaterial({
        map: wingTexture(k),
        alphaTest: 0.5,
        side: 2,
        emissive: '#ffffff',
        emissiveMap: wingTexture(k),
        emissiveIntensity: 0.18,
      }),
    );
    const q = new THREE.Group();
    m.scale.x = s;
    q.add(m);
    q.userData.s = s;
    G.add(q);
    w.push(q);
  }
  G.add(
    loftBody(
      [
        [0, -0.055, 0, 0.002, 0.002],
        [0, -0.03, 0.001, 0.007, 0.007],
        [0, 0, 0.002, 0.009, 0.009],
        [0, 0.025, 0.003, 0.009, 0.009],
        [0, 0.04, 0.004, 0.007, 0.007],
        [0, 0.05, 0.004, 0.002, 0.002],
      ],
      (u) => (u < 0.45 && ((u * 22) | 0) % 2 ? '#5a4636' : '#2b211b'),
      8,
      18,
    ),
  );
  for (const s of [-1, 1]) {
    const a = cylinder(0.0012, 0.0012, 0.05, bd, s * 0.012, 0.07, 0.008, 4);
    a.rotation.z = -s * 0.45;
    G.add(a, sphere(0.0032, bd, s * 0.0235, 0.092, 0.008, 1, 1, 1, 6));
  }
  G.rotation.x = 0.5;
  G.userData.w = w;
  return G;
}
/* shore crab */

export /* shore crab */
function crabModel() {
  const G = new THREE.Group();
  const b = new THREE.Group();
  const m = matte('#d9553a');
  const dk = matte('#a83a27');
  b.add(
    loftBody(
      [
        [0, 0.07, -0.085, 0.03, 0.008],
        [0, 0.08, -0.06, 0.085, 0.026],
        [0, 0.088, -0.01, 0.13, 0.04],
        [0, 0.086, 0.04, 0.14, 0.036],
        [0, 0.078, 0.075, 0.1, 0.022],
        [0, 0.074, 0.088, 0.05, 0.006],
      ],
      (u, s, p) =>
        s < -0.25
          ? '#f0c8a4'
          : Math.hypot(Math.abs(p.x) - 0.05, p.z + 0.005) < 0.017 || Math.hypot(p.x, p.z - 0.035) < 0.013
            ? '#8f2f20'
            : colorJitter(p, 70) > 0.2
              ? '#c2452e'
              : '#de5f41',
      22,
      24,
    ),
  );
  for (const s of [-1, 1]) {
    b.add(
      cylinder(0.006, 0.007, 0.045, m, s * 0.04, 0.112, 0.075, 8),
      ...beadEye(0.0135, s * 0.04, 0.139, 0.078),
    );
    for (let i = 0; i < 3; i++) {
      b.add(new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.02, 6), dk));
      b.children[b.children.length - 1].position.set(s * (0.075 + i * 0.024), 0.086, 0.076 - i * 0.018);
    }
  }
  G.add(b);
  const L = [];
  const cl = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const l = new THREE.Group();
      const a = cylinder(0.011, 0.009, 0.085, m, s * 0.036, 0.022, 0, 8);
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.105, 8), dk);
      a.rotation.z = -s * 1.0;
      c.position.set(s * 0.086, -0.008, 0);
      c.rotation.z = s * (Math.PI - 0.38);
      l.add(a, c, sphere(0.0105, m, s * 0.072, 0.044, 0, 1, 1, 1, 8));
      l.position.set(s * 0.105, 0.06, -0.055 + i * 0.032);
      l.rotation.y = -s * (-0.55 + i * 0.32) * -1;
      G.add(l);
      L.push(l);
    }
    const c = new THREE.Group();
    const ar = cylinder(0.014, 0.017, 0.075, m, s * 0.026, 0.004, 0.018, 10);
    ar.rotation.set(1.0, 0, -s * 0.95);
    c.add(ar);
    const pn = loftBody(
      [
        [0, 0, -0.03, 0.012, 0.013],
        [s * 0.004, 0.002, -0.005, 0.03, 0.027],
        [s * 0.003, 0.004, 0.025, 0.033, 0.03],
        [-s * 0.004, 0.007, 0.058, 0.017, 0.018],
        [-s * 0.02, 0.009, 0.088, 0.004, 0.005],
      ],
      (u) => (u > 0.8 ? '#f6dcc0' : u > 0.55 ? '#e8744f' : '#dd5a3a'),
      14,
      20,
    );
    const th = loftBody(
      [
        [-s * 0.012, -0.003, 0.03, 0.012, 0.011],
        [-s * 0.03, -0.002, 0.045, 0.011, 0.011],
        [-s * 0.034, 0.0, 0.078, 0.003, 0.003],
      ],
      (u) => (u > 0.6 ? '#f6dcc0' : '#c94c32'),
      8,
      10,
    );
    const h = group(pn, th);
    h.scale.setScalar(1.15);
    h.position.set(s * 0.062, 0.014, 0.05);
    h.rotation.y = -s * 0.35;
    c.add(h);
    c.position.set(s * 0.1, 0.072, 0.05);
    G.add(c);
    cl.push(c);
  }
  G.userData.legs = L;
  G.userData.claws = cl;
  G.userData.side = 1;
  G.userData.bob = b;
  return G;
}
/* aquarium fish, nose toward +x */

export /* aquarium fish, nose toward +x */
const FISH_COLORS = [
  ['#f47a24', '#fff8ee', '#f59a4a'],
  ['#3f7fd0', '#f6d84a', '#6fb0f0'],
  ['#f6c93f', '#fff3c8', '#f9dc7a'],
  ['#e0503f', '#fff', '#f08a7a'],
];

export function fishModel(i) {
  const K = FISH_COLORS[i % 4];
  const G = new THREE.Group();
  const b = loftBody(
    [
      [0, 0, -0.062, 0.006, 0.02],
      [0, 0, -0.045, 0.01, 0.02],
      [0, 0.002, -0.015, 0.022, 0.042],
      [0, 0.002, 0.02, 0.026, 0.046],
      [0, 0, 0.048, 0.02, 0.032],
      [0, -0.003, 0.066, 0.005, 0.007],
    ],
    (u, s, p) =>
      i % 4 === 0
        ? Math.abs(u - 0.36) < 0.045 || Math.abs(u - 0.72) < 0.05
          ? '#fff'
          : K[0]
        : i % 4 === 1
          ? u < 0.18
            ? K[1]
            : s < -0.5
              ? K[2]
              : K[0]
          : s < -0.45
            ? K[1]
            : K[0],
    12,
    24,
  );
  const fin = (pts, a = 0.85) => {
    const h = new THREE.Shape();
    h.moveTo(...pts[0]);
    for (let j = 1; j < pts.length; j++) {
      h.quadraticCurveTo(...pts[j]);
    }
    const m = new THREE.Mesh(
      new THREE.ShapeGeometry(h, 8),
      matte(i % 4 === 1 ? K[1] : K[2], {
        side: 2,
        transparent: true,
        opacity: a,
      }),
    );
    return m;
  };
  const T = new THREE.Group();
  const t = fin([
    [0, 0],
    [-0.03, 0.05, -0.065, 0.052],
    [-0.045, 0.012, -0.05, 0],
    [-0.045, -0.012, -0.065, -0.052],
    [-0.03, -0.05, 0, 0],
  ]);
  const d = fin([
    [-0.04, 0.03],
    [-0.03, 0.085, 0.0, 0.078],
    [0.03, 0.07, 0.035, 0.038],
    [0, 0.03, -0.04, 0.03],
  ]);
  const v = fin([
    [-0.03, -0.03],
    [-0.045, -0.075, -0.02, -0.07],
    [0.0, -0.06, 0.012, -0.036],
    [0, -0.03, -0.03, -0.03],
  ]);
  b.rotation.y = Math.PI / 2;
  T.position.x = -0.055;
  T.add(t);
  G.add(b, T, d, v);
  for (const s of [-1, 1]) {
    const e = beadEye(0.0085, 0.0001, 0, 0);
    const g = group(...e);
    g.position.set(0.043, 0.01, s * 0.0175);
    G.add(g);
  }
  G.userData.tf = T;
  return G;
}
/* legs step, tails flick and bodies bob with however fast the animal is really going */

export /* legs step, tails flick and bodies bob with however fast the animal is really going */
const animateCritter = extensible(function (o, dt) {
  const u = o.userData;
  if (!u.legs || dt <= 0) {
    return;
  }
  const L = u.lp || (u.lp = [o.position.x, o.position.z, 0, 0]);
  const v = Math.min(4, Math.hypot(o.position.x - L[0], o.position.z - L[1]) / dt);
  L[2] = lerp(L[2], v, ease(12, dt));
  L[0] = o.position.x;
  L[1] = o.position.z;
  const s = L[2];
  const go = clamp(s * 4, 0, 1);
  L[3] += dt * (u.big ? 2.4 + s * 6.2 : 5 + Math.min(30, s * 26)) * go;
  const fly = o.position.y > 0.35 && u.w;
  u.legs.forEach((l, i) => {
    if (fly) {
      l.rotation.x = 1.2;
      return;
    }
    if (u.side) {
      l.rotation.z = Math.sin(L[3] * 1.5 + i * 1.9) * 0.32 * go;
      return;
    }
    const four = u.legs.length === 4;
    l.rotation.x =
      Math.sin(L[3] + (four ? (i % 2 ? 2.4 : 0) + (i > 1 ? 0.5 : 0) : i * PI)) *
      (u.big ? clamp(0.16 + s * 0.3, 0, 0.72) : four ? 0.8 : 0.62) *
      go;
  });
  if (u.bob) {
    if (u.w && !u.side) {
      u.bob.rotation.z = Math.sin(L[3]) * 0.09 * go;
    } else if (!u.side) {
      u.bob.rotation.x = Math.sin(L[3]) * (u.big ? 0.015 : 0.1) * go;
    }
  }
  if (u.tail) {
    u.tk = (u.tk || 0) - dt;
    if (u.tk < -randomBetween(5, 2)) {
      u.tk = 0.5;
    }
    u.tail.rotation.x =
      -0.55 * clamp(s * 0.5, 0, 1) +
      (u.tk > 0 ? Math.sin(u.tk * 25) * 0.16 : 0) +
      Math.sin(clock.now * 1.7) * 0.04;
  }
  if (u.claws) {
    u.claws.forEach((c, i) => {
      c.rotation.x = -Math.max(0, Math.sin(clock.now * 1.3 + i * 2.2)) * 0.35;
    });
  }
});
