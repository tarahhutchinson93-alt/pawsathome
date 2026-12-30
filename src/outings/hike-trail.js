/**
 * A proper mountain trail
 */
import * as THREE from 'three';
import { extendMethod } from '../core/extensible.js';
import { clamp, color, lerp, noise, pick, randomBetween, smoothstep, vec3 } from '../core/helpers.js';
import { HALF_PI, PI, TAU } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { IS_NIGHT, canvasTexture, grassPalette, placeAt, treePalette } from '../engine/renderer.js';
import { cylinder, extrude, group, roundedBox, sphere } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { roomTextures } from '../house/room-styles.js';
import { ROCK_COLORS, rockModel } from './countryside.js';
import { OUTINGS, pineTree } from './destinations.js';
import { graphics } from '../state/graphics.js';
import { season } from '../state/season.js';

export const hillHeight = (x, z) => {
  if (z > -6.8) {
    return 0;
  }
  const t = smoothstep(-6.8, -27, z);
  return (
    t * 6.2 * (0.82 + 0.34 * noise(x * 0.085, z * 0.06, 4)) +
    0.42 * Math.max(0, noise(x * 0.21, z * 0.19, 1) + 0.2) * smoothstep(-7, -10, z)
  );
};

export const TRAIL_POINTS = [
  [-0.7, 0.75],
  [-1.15, -0.5],
  [-1.3, -1.8],
  [-1.2, -3.1],
  [-0.4, -4.6],
  [1.3, -5.8],
  [3.6, -7.2],
  [4.9, -9],
  [3.4, -10.9],
  [-0.2, -12.2],
  [-3.6, -13.6],
  [-4.2, -15.6],
  [-1.4, -17.2],
  [2.4, -18.6],
  [4, -20.8],
  [2.2, -23],
  [0.4, -25],
];

export const dirtTexture = () =>
  roomTextures.trail ||
  (roomTextures.trail = (() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 128;
    const x = c.getContext('2d');
    const S1 = season.isWinter
      ? ['#e4eaf2', '#cfdae6', '#f6f9fd', '#b9c6d4']
      : ['#c49f6d', '#b08a59', '#d8b98a', '#94714a'];
    const e = (i, s) =>
      9 +
      7 *
        (Math.sin((i / 1024) * TAU * 5 + s) +
          0.6 * Math.sin((i / 1024) * TAU * 13 + s * 2) +
          0.5 * Math.sin((i / 1024) * TAU * 29 + s * 3));
    x.beginPath();
    for (let i = 0; i <= 1024; i += 4) {
      x.lineTo(i, Math.max(1, e(i, 1)));
    }
    for (let i = 1024; i >= 0; i -= 4) {
      x.lineTo(i, 128 - Math.max(1, e(i, 4)));
    }
    x.closePath();
    x.save();
    x.clip();
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, S1[1]);
    g.addColorStop(0.3, S1[0]);
    g.addColorStop(0.5, S1[2]);
    g.addColorStop(0.7, S1[0]);
    g.addColorStop(1, S1[1]);
    x.fillStyle = g;
    x.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 900; i++) {
      x.globalAlpha = 0.35 + 0.4 * Math.random();
      x.fillStyle = S1[i % 4];
      const r = 1 + Math.random() * 3.2;
      x.beginPath();
      x.ellipse(Math.random() * 1024, Math.random() * 128, r * 1.4, r, 0, 0, 7);
      x.fill();
    }
    x.globalAlpha = 0.3;
    x.fillStyle = S1[3];
    for (let i = 0; i < 20; i++) {
      const X = i * 51 + 12;
      const Y = 48 + (i % 2) * 30;
      x.beginPath();
      x.ellipse(X, Y, 6, 5, 0, 0, 7);
      x.fill();
      for (const [a, b] of [
        [8, -6],
        [11, -2],
        [11, 3],
        [8, 7],
      ]) {
        x.beginPath();
        x.ellipse(X + a, Y + b, 2.4, 2, 0, 0, 7);
        x.fill();
      }
    }
    x.restore();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  })());

export const dirtMaterial = (rx, o = {}) => {
  const t = dirtTexture().clone();
  t.needsUpdate = true;
  t.repeat.set(rx, 1);
  return new THREE.MeshLambertMaterial({
    map: t,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    ...o,
  });
};

export /* lay a path along a curve and drape it over the land */
function ribbon(pts, w, yf, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => vec3(p[0], 0, p[1])));
  const L = c.getLength();
  const n = Math.ceil(L * 4);
  const P = [];
  const U = [];
  const I2 = [];
  const m = o.across || 5;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = c.getPointAt(u);
    const t = c.getTangentAt(u);
    const W = w * (typeof o.w === 'function' ? o.w(u) : 1);
    for (let j = 0; j <= m; j++) {
      const v = j / m - 0.5;
      const x = p.x - t.z * v * W;
      const z = p.z + t.x * v * W;
      P.push(x, yf(x, z) + 0.014, z);
      U.push((u * L) / 3.2, j / m);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j;
      const b = a + m + 1;
      I2.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I2);
  g.computeVertexNormals();
  const nr = g.attributes.normal;
  if (nr.getY(3) < 0) {
    for (let i = 0; i < I2.length; i += 3) {
      [I2[i], I2[i + 1]] = [I2[i + 1], I2[i]];
    }
    g.setIndex(I2);
    g.computeVertexNormals();
  }
  const M = new THREE.Mesh(g, o.m || dirtMaterial(1));
  M.receiveShadow = true;
  M.renderOrder = 1;
  M.curve = c;
  return M;
}

export const birchTree = (s) => {
  const t = group(
    cylinder(
      0.09 * s,
      0.13 * s,
      2.3 * s,
      matte('#f3efe6', {
        map: canvasTexture(
          64,
          128,
          (x) => {
            x.fillStyle = '#f5f1e8';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#3d3833';
            for (let i = 0; i < 26; i++) {
              x.fillRect(randomBetween(60), randomBetween(128), randomBetween(18, 5), randomBetween(3, 1));
            }
          },
          1,
          1,
        ),
      }),
      0,
      1.15 * s,
      0,
      12,
    ),
  );
  const c = treePalette();
  for (const [a, b, d, r] of [
    [0, 2.65, 0, 0.7],
    [-0.45, 2.25, 0.1, 0.48],
    [0.5, 2.35, 0, 0.5],
    [0.1, 3.15, 0, 0.46],
  ]) {
    t.add(sphere(r * s, fabric(c[((a * 7 + 9) | 0) % 4]), a * s, b * s, d * s, 1, 0.92, 1, 16));
  }
  return t;
};

export const fernModel = (s) => {
  const g = new THREE.Group();
  const m = matte(season.isWinter ? '#a9bfae' : '#5f9e57', {
    side: 2,
  });
  const q = new THREE.Shape();
  q.moveTo(0, 0);
  q.quadraticCurveTo(0.05, 0.16, 0, 0.42);
  q.quadraticCurveTo(-0.05, 0.16, 0, 0);
  const G = new THREE.ShapeGeometry(q, 6);
  {
    const p = G.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setZ(i, p.getY(i) ** 2 * 1.15);
    }
  }
  G.computeVertexNormals();
  for (let i = 0; i < 9; i++) {
    const l = new THREE.Mesh(G, m);
    l.rotation.y = i * 0.7;
    l.rotation.order = 'YXZ';
    l.rotation.x = 0.45;
    l.scale.setScalar(s * (0.8 + (i % 3) * 0.18));
    g.add(l);
  }
  return g;
};

export const mushroomModel = (s, c = '#e0503f') => {
  const g = group(
    cylinder(0.022 * s, 0.03 * s, 0.1 * s, matte('#fbf3e4'), 0, 0.05 * s, 0, 10),
    sphere(0.07 * s, matte(c), 0, 0.1 * s, 0, 1, 0.68, 1, 16),
  );
  for (let i = 0; i < 5; i++) {
    g.add(
      sphere(
        0.011 * s,
        matte('#fffaf0'),
        Math.cos(i * 1.26) * 0.042 * s,
        0.137 * s,
        Math.sin(i * 1.26) * 0.042 * s,
        1,
        0.5,
        1,
        6,
      ),
    );
  }
  return g;
};

export const trailBlaze = (n, c = '#f2c14e') =>
  group(
    cylinder(0.055, 0.065, 0.72, wood('#9a7048'), 0, 0.36, 0, 10),
    roundedBox(0.13, 0.17, 0.03, 0.01, matte(c), 0, 0.52, 0.055),
    (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.04, -0.035);
      s.lineTo(0.04, -0.035);
      s.lineTo(0, 0.045);
      const a = extrude(s, 0.004, matte('#5a3a24'));
      a.position.set(0, 0.52, 0.072);
      return a;
    })(),
  );

export const logStep = (w = 0.95) => {
  const l = cylinder(0.06, 0.065, w, wood('#8a6242'), 0, 0.03, 0, 12);
  l.rotation.z = HALF_PI;
  return group(l);
};

export const railFence = (pts, yf, side) => {
  const g = new THREE.Group();
  const m = wood('#a87f55');
  const c = new THREE.CatmullRomCurve3(pts.map((p) => vec3(p[0], 0, p[1])));
  const n = Math.max(2, Math.round(c.getLength() / 1.05));
  let pv = null;
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n);
    const t = c.getTangentAt(i / n);
    const x = p.x - t.z * side;
    const z = p.z + t.x * side;
    const y = yf(x, z);
    g.add(cylinder(0.036, 0.042, 0.62, m, x, y + 0.3, z, 8));
    if (pv) {
      for (const h of [0.3, 0.54]) {
        const a = vec3(pv[0], pv[1] + h, pv[2]);
        const b = vec3(x, y + h, z);
        const r = cylinder(0.02, 0.02, a.distanceTo(b), m, 0, 0, 0, 7);
        r.position.copy(a).lerp(b, 0.5);
        r.quaternion.setFromUnitVectors(vec3(0, 1, 0), b.clone().sub(a).normalize());
        g.add(r);
      }
    }
    pv = [x, y, z];
  }
  return g;
};

/** Runs once at start-up, in the order listed in app/features.js. */
function extendMk(base) {
  return function (g) {
    this.br = TRAIL_POINTS.filter((p) => p[1] > -9).flatMap((p, i, a) =>
      a[i + 1]
        ? [0, 0.25, 0.5, 0.75].map((k) => [lerp(p[0], a[i + 1][0], k), lerp(p[1], a[i + 1][1], k)])
        : [p],
    );
    base.call(this, g);
    const near = this.near;
    /* the slope behind, with the pines standing on it */
    const H = (this.hillG = new THREE.Group());
    const hg = new THREE.PlaneGeometry(116, 29, 92, 46);
    const P = hg.attributes.position;
    const col = [];
    const cs = grassPalette().map(color);
    const q = color('#fff');
    hg.rotateX(-Math.PI / 2);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i);
      const z = P.getZ(i) - 21.2;
      P.setZ(i, z);
      P.setY(i, hillHeight(x, z) - 0.03);
      const k = noise(x * 0.5, z * 0.5, 2) + 0.5 * noise(x * 1.7, z * 1.7, 6);
      q.copy(cs[0])
        .lerp(cs[k > 0 ? 2 : 1], clamp(Math.abs(k) * 1.2, 0, 1))
        .multiplyScalar(lerp(1, 0.86, smoothstep(-8, -26, z)));
      if (IS_NIGHT) {
        q.multiplyScalar(0.92);
      }
      col.push(q.r, q.g, q.b);
    }
    hg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    hg.computeVertexNormals();
    const hm = new THREE.Mesh(
      hg,
      matte('#fff', {
        vertexColors: true,
      }),
    );
    hm.receiveShadow = true;
    H.add(hm);
    g.add(H);
    const pines = [];
    near.traverse((o) => {
      if (o.isGroup && o.parent && o.parent.parent === near && o.position.z < -8.5) {
        pines.push(o);
      }
    });
    for (const o of pines) {
      H.add(o);
    }
    const free = (x, z, d = 1.3) =>
      TRAIL_POINTS.every((p, i) => {
        const b = TRAIL_POINTS[i + 1];
        if (!b) {
          return Math.hypot(x - p[0], z - p[1]) > d;
        }
        const t = clamp(
          ((x - p[0]) * (b[0] - p[0]) + (z - p[1]) * (b[1] - p[1])) /
            ((b[0] - p[0]) ** 2 + (b[1] - p[1]) ** 2),
          0,
          1,
        );
        return Math.hypot(x - lerp(p[0], b[0], t), z - lerp(p[1], b[1], t)) > d;
      });
    for (let i = 0, k = 0; k < (graphics.qualityReduction ? 26 : 46) && i < 300; i++) {
      const x = randomBetween(26, -26);
      const z = randomBetween(-9, -31);
      if (!free(x, z, 1.5)) {
        continue;
      }
      const s = randomBetween(1.15, 0.65);
      placeAt(
        H,
        i % 5 === 0 ? birchTree(s) : pineTree(s, pick(['#4f8468', '#477a5e', '#5a8f6c'])),
        x,
        0,
        z,
        i,
      );
      k++;
    }
    for (const o of H.children) {
      if (o.isGroup && o.position.z < -6.8) {
        if (!free(o.position.x, o.position.z, 1.1)) {
          o.position.x += o.position.x > 0 ? 2.6 : -2.6;
        }
        o.position.y = hillHeight(o.position.x, o.position.z) - 0.06;
      }
    }
    /* the trail itself: worn dirt with ragged edges, winding up and over */
    this.path.material = dirtMaterial(12.5);
    this.path.position.y = 0.012;
    this.path.renderOrder = 1;
    const lo = TRAIL_POINTS.slice(0, 7);
    const up2 = TRAIL_POINTS.slice(5);
    const a = ribbon(lo, 1.02, hillHeight, {
      w: (u) => lerp(1.1, 0.86, u),
    });
    near.add(a);
    const b = ribbon(up2, 0.9, hillHeight, {
      w: (u) => lerp(1, 0.62, u),
    });
    H.add(b);
    for (const [c, G, us] of [
      [a.curve, near, [0.3, 0.4, 0.5, 0.6, 0.7]],
      [b.curve, H, [0.12, 0.2, 0.28, 0.4, 0.48, 0.6]],
    ]) {
      for (const u of us) {
        const p = c.getPointAt(u);
        const t = c.getTangentAt(u);
        const l = logStep(G === near ? 1 : 0.85);
        l.position.set(p.x, hillHeight(p.x, p.z) + 0.0, p.z);
        l.rotation.y = Math.atan2(t.x, t.z);
        l.traverse((m) => {
          m.castShadow = m.receiveShadow = true;
        });
        G.add(l);
      }
    }
    H.add(
      railFence(
        [
          [3.6, -7.2],
          [4.9, -9],
          [3.4, -10.9],
          [-0.2, -12.2],
        ],
        hillHeight,
        0.62,
      ),
      railFence(
        [
          [-3.6, -13.6],
          [-4.2, -15.6],
          [-1.4, -17.2],
        ],
        hillHeight,
        0.6,
      ),
    );
    for (const [x, z, G] of [
      [-1.95, -1.35, near],
      [-0.05, -5.4, near],
      [4.2, -8.1, H],
      [-0.4, -11.4, H],
      [-2.9, -16.2, H],
    ]) {
      const m = trailBlaze();
      placeAt(G, m, x, hillHeight(x, z), z, randomBetween(0.3, -0.3));
    }
    /* edging stones, ferns, mushrooms, a bench and the map board */
    const st = rockModel('#b0a89b');
    for (let i = 0; i < 34; i++) {
      const x = -9 + i * 0.56 + randomBetween(0.15);
      const s = i % 2 ? -1 : 1;
      const z = 0.85 - Math.sin(x * 0.4) * 0.18 + s * randomBetween(0.76, 0.68);
      if (s < 0 && x > -1.8 && x < 0.2) {
        continue;
      }
      const r = sphere(randomBetween(0.085, 0.045), st, x, 0.02, z, 1.25, 0.7, 1, 8);
      r.castShadow = true;
      near.add(r);
    }
    for (const [x, z, s] of [
      [-2.75, -2.2, 0.7],
      [-3.1, -2.75, 0.9],
      [1.95, -3.4, 0.8],
      [5.7, -0.9, 0.9],
      [-5.9, 1.9, 0.9],
      [6.1, 2.2, 1],
      [-2.05, -4, 0.7],
      [0.75, -5, 0.75],
      [5.75, -1.6, 0.65],
    ]) {
      placeAt(near, fernModel(s), x, 0, z, x * 3);
    }
    if (!season.isWinter) {
      for (const [x, z, s, c] of [
        [-2.4, -3.05, 1.1],
        [-2.25, -2.95, 0.8],
        [5.45, -1.25, 1.2, '#d99a5a'],
        [5.6, -1.1, 0.8, '#d99a5a'],
        [0.9, -4.7, 1],
      ]) {
        placeAt(near, mushroomModel(s, c), x, 0, z);
      }
    }
    const w = wood('#a87f55');
    placeAt(
      near,
      group(
        cylinder(0.05, 0.06, 1.35, w, -0.42, 0.67, 0, 10),
        cylinder(0.05, 0.06, 1.35, w, 0.42, 0.67, 0, 10),
        roundedBox(1, 0.62, 0.05, 0.02, wood('#c98d58'), 0, 0.92, 0),
        new THREE.Mesh(
          new THREE.PlaneGeometry(0.88, 0.5),
          matte('#fff', {
            map: canvasTexture(256, 144, (x) => {
              x.fillStyle = '#f6ecd2';
              x.fillRect(0, 0, 256, 144);
              x.fillStyle = '#a9cf8f';
              x.beginPath();
              x.moveTo(0, 144);
              x.lineTo(60, 50);
              x.lineTo(110, 100);
              x.lineTo(170, 30);
              x.lineTo(256, 120);
              x.lineTo(256, 144);
              x.fill();
              x.fillStyle = '#6fb3d9';
              x.beginPath();
              x.ellipse(50, 118, 26, 10, 0, 0, 7);
              x.fill();
              x.strokeStyle = '#c4573a';
              x.lineWidth = 5;
              x.setLineDash([11, 7]);
              x.beginPath();
              x.moveTo(20, 132);
              x.bezierCurveTo(110, 150, 60, 80, 150, 96);
              x.bezierCurveTo(210, 104, 150, 56, 172, 38);
              x.stroke();
              x.setLineDash([]);
              x.fillStyle = '#c4573a';
              x.beginPath();
              x.arc(20, 132, 7, 0, 7);
              x.fill();
              x.fillStyle = '#4a2f1c';
              x.font = '800 19px Inter,sans-serif';
              x.fillText('Lookout Trail', 12, 24);
            }),
          }),
        ),
        (() => {
          const r = roundedBox(1.25, 0.05, 0.42, 0.02, wood('#8a5a34'), 0, 1.36, 0.03);
          r.rotation.x = 0.22;
          return r;
        })(),
      ),
      -3.05,
      0,
      -2.35,
      0.32,
    );
    near.children[near.children.length - 1].children[3].position.set(0, 0.92, 0.03);
    const be = group(
      roundedBox(1, 0.06, 0.3, 0.02, w, 0, 0.34, 0),
      roundedBox(1, 0.2, 0.045, 0.02, w, 0, 0.56, -0.14),
    );
    for (const s of [-0.38, 0.38]) {
      be.add(
        roundedBox(0.07, 0.34, 0.26, 0.02, wood('#8a6242'), s, 0.17, 0),
        roundedBox(0.05, 0.4, 0.05, 0.01, wood('#8a6242'), s, 0.46, -0.15),
      );
    }
    placeAt(near, be, 6.4, 0, -0.35, -0.6);
    for (const [x, z, s] of [
      [7.1, -1.7, 1.15],
      [-7.2, -1.3, 1.05],
      [7.9, -3.1, 1.1],
    ]) {
      placeAt(near, birchTree(s), x, 0, z, x);
    }
    /* a little stream under a wooden bridge */
    const wm = new THREE.MeshStandardMaterial({
      color: '#4a9fbc',
      roughness: 0.12,
      envMapIntensity: 0.7,
    });
    near.add(
      ribbon(
        [
          [-5.6, -3.2],
          [-6.4, -2.2],
          [-6.7, -0.6],
          [-6.6, 0.9],
          [-7, 2.6],
          [-6.8, 5],
        ],
        0.8,
        () => 0.004,
        {
          m: wm,
        },
      ),
    );
    const br = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      br.add(
        roundedBox(
          0.17,
          0.05,
          1.25,
          0.012,
          wood(i % 2 ? '#b98a5c' : '#c49567'),
          -0.76 + i * 0.19,
          0.13 + 0.09 * Math.sin((i / 8) * PI),
          0,
        ),
      );
    }
    for (const s of [-1, 1]) {
      for (const x of [-0.75, 0, 0.75]) {
        br.add(cylinder(0.032, 0.036, 0.5, w, x, 0.4, s * 0.6, 8));
      }
      br.add(roundedBox(1.62, 0.05, 0.05, 0.015, w, 0, 0.63, s * 0.6));
    }
    placeAt(near, br, -6.6, 0, 0.95, 0);
    for (let i = 0; i < 10; i++) {
      placeAt(
        near,
        ROCK_COLORS(randomBetween(0.17, 0.09), '#a49c90', 0.6),
        -6.6 + (i % 2 ? 0.5 : -0.5) + randomBetween(0.08, -0.08),
        0.0,
        -2 + i * 0.62 + (i % 5 === 4 ? 0.5 : 0),
        i,
      );
    }
    /* a flag on the summit and the bigger deer family spots */
    const D = this.crit.filter((c) => c.k === 'deer');
    [
      [-2.3, -4.7, 0.9],
      [-1.75, -4.05, 0.2],
      [2.4, -4.9, 2.4],
    ].forEach(([x, z, r], i) => {
      const c = D[i];
      if (c) {
        c.x = x;
        c.z = z;
        c.o.position.set(x, 0, z);
        c.o.rotation.y = r;
      }
    });
  };
}

export function setup() {
  extendMethod(OUTINGS.hike, 'mk', extendMk);
}
