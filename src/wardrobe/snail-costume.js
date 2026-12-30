/**
 * A fourth real pup, and a snail costume of our own
 */
import * as THREE from 'three';
import { BREED_RECORDINGS } from '../audio/recorded-voices.js';
import { clamp, lerp, noise, smoothstep, vec3 } from '../core/helpers.js';
import { HALF_PI, TAU } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { canvasTexture } from '../engine/renderer.js';
import { cylinder, group, sphere, torus } from '../engine/shapes.js';
import { fabric } from '../engine/surface-materials.js';
import { roomTextures } from '../house/room-styles.js';
import { BREEDS, mixColor } from '../pets/breeds/base-breeds.js';
import { paintFreckles, withFriendlyLook } from '../pets/breeds/designer-breeds.js';
import { BASE_BREEDS } from '../pets/breeds/mixed-breeds.js';
import { BREED_GROUPS } from '../pets/breeds/more-breeds.js';
import { BREED_WEIGHT_KG } from '../pets/growth/life-stages.js';
import { BREED_DRIVES } from '../pets/personality/breed-drives.js';
import { neckwear } from './base-items.js';
import { hatDome, placeOnBack } from './everyday-items.js';
import { addItem, glossy } from './party-items.js';

export /* toadstool collar */
const toadstoolTexture = (c) =>
  roomTextures['tc' + c] ||
  (roomTextures['tc' + c] = canvasTexture(
    128,
    64,
    (x) => {
      x.fillStyle = c;
      x.fillRect(0, 0, 128, 64);
      const t = (a, b, k) => {
        x.fillStyle = '#fff3dc';
        x.fillRect(a - 4 * k, b, 8 * k, 13 * k);
        x.fillStyle = '#d8433b';
        x.beginPath();
        x.arc(a, b + 2, 13 * k, Math.PI, 0);
        x.fill();
        x.fillStyle = '#fff';
        for (const [u, v] of [
          [-6, -3],
          [1, -7],
          [7, -2],
        ]) {
          x.beginPath();
          x.arc(a + u * k, b + v * k, 2.2 * k, 0, 7);
          x.fill();
        }
      };
      t(32, 30, 1.2);
      x.fillStyle = '#8fc26a';
      x.beginPath();
      x.ellipse(94, 32, 17, 8, -0.6, 0, 7);
      x.fill();
      x.strokeStyle = c;
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(81, 41);
      x.lineTo(107, 23);
      x.stroke();
    },
    7,
    1,
  ));

export /* the snail: a honey-bun shell on a padded saddle, and a sleepy hood */
const SNAIL_COLORS = [
  ['#b06a2c', '#f1d7a4', '#efe4cf', '#8ea36f'],
  ['#6b4d84', '#d6bcdc', '#e9e0ea', '#c98d58'],
  ['#56744f', '#d8e2b4', '#e8dcc4', '#b5654a'],
  ['#96432f', '#f0c598', '#f3e6d3', '#5f7f86'],
];

export function snailShellModel(R, a, b) {
  const N = 150;
  const K = 14;
  const v = [];
  const co = [];
  const ix = [];
  const A = new THREE.Color(a);
  const B = new THREE.Color(b);
  const C = new THREE.Color();
  const T = 2.45 * TAU;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const th = -0.75 + t * T;
    const k = Math.exp(-t * 1.95);
    const r = R * 0.6 * k;
    const w = R * 0.4 * k * Math.min(1, 0.7 + t * 6);
    const cy = -Math.cos(th) * r;
    const cz = -Math.sin(th) * r;
    const ny = -Math.cos(th);
    const nz = -Math.sin(th);
    for (let j = 0; j <= K; j++) {
      const f = (j / K) * TAU;
      const x = Math.sin(f) * w * (1.1 + 0.75 * t);
      const o = Math.cos(f) * w;
      v.push(x, cy + ny * o, cz + nz * o);
      const s =
        smoothstep(0.35, 0.62, Math.sin(f) * Math.sign(Math.sin(f)) * smoothstep(-0.9, -0.1, Math.cos(f))) *
        (0.5 + 0.5 * smoothstep(-0.3, 0.3, Math.cos(f + 0.5 * Math.sign(Math.sin(f)))));
      C.copy(A)
        .lerp(B, s * 0.85)
        .multiplyScalar(0.93 + 0.07 * Math.sin(th * 9));
      co.push(C.r, C.g, C.b);
    }
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < K; j++) {
      const p = i * (K + 1) + j;
      ix.push(p, p + 1, p + K + 1, p + 1, p + K + 2, p + K + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(co, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return new THREE.Mesh(
    g,
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: 2,
    }),
  );
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  {
    const P = {
      jackmix: withFriendlyLook({
        n: 'Jack Russell Mix',
        d: 'One tan patch, two tan ears, always grinning',
        names: ['Nugget', 'Scout', 'Benji'],
        ear: 'up',
        earL: 1.5,
        ew: 1.16,
        inP: 0.42,
        tail: 'plain',
        tf: 0.95,
        H: 0.33,
        L: 0.47,
        R: 1,
        hs: 1.02,
        sn: 1.1,
        sw: 0.88,
        dome: 0.3,
        eyeB: 1.04,
        noseK: 1.1,
        ct: 'smooth',
        fur: 0.6,
        c: '#fdfaf4',
        eye: '#2a1810',
        nose: '#19181b',
        wear: {
          neck: {
            id: 'toadcol',
            c: 0,
          },
        },
        paint(c, p, n, q, w) {
          const T = '#b9783f';
          const L = '#d3a066';
          const P = '#eebdb0';
          const K = '#6d5a50';
          const g = noise(p.x * 30, p.y * 24, p.z * 30);
          const st = smoothstep(-0.2, 0.5, g);
          const f = clamp(w.head + w.cheek + w.muz, 0, 1);
          mixColor(c, T, w.ear);
          mixColor(c, T, w.head * smoothstep(0.72, 0.95, q.y) * smoothstep(0.3, 0.45, Math.abs(q.x)) * 0.6);
          mixColor(c, '#8f5a30', w.ear * st * 0.3);
          mixColor(c, P, w.ear * smoothstep(0.8, 0.98, n.z) * 0.2);
          /* the patch over the right eye runs back across the cheek */
          const pa = Math.hypot((q.x + 0.52) * 0.95, (q.y - 0.02 + (-q.x - 0.44) * 0.45) * 1.25) + g * 0.05;
          mixColor(c, L, f * smoothstep(0.42, 0.27, pa) * smoothstep(-0.35, -0.05, q.z) * 0.95);
          mixColor(
            c,
            T,
            f * smoothstep(0.27, 0.16, Math.hypot(q.x + 0.42, q.y - 0.12)) * smoothstep(0.1, 0.4, q.z) * 0.7,
          );
          mixColor(
            c,
            '#a08a80',
            w.head *
              smoothstep(0.2, 0.12, Math.hypot(q.x - 0.44, q.y - 0.09)) *
              smoothstep(0.2, 0.5, q.z) *
              0.6,
          );
          mixColor(c, K, (w.muz + w.cheek * 0.35) * paintFreckles(p, 0.42) * 0.7);
          mixColor(
            c,
            P,
            w.muz * smoothstep(0.35, 0.6, q.z) * 0.18 +
              w.body * smoothstep(-0.45, -0.95, n.y) * 0.4 +
              w.paw * 0.12,
          );
          mixColor(c, '#f1e8da', (w.body + w.leg) * st * 0.35);
          /* saddle spot right at the base of the tail */
          const M0 = Math.hypot(p.x * 1.05, (p.z + 0.235) * 1.5) + g * 0.012;
          mixColor(c, T, (w.body * smoothstep(0.1, 0.55, n.y) + w.tail * 0.9) * smoothstep(0.11, 0.075, M0));
        },
      }),
    };
    Object.assign(BREEDS, P);
    Object.assign(BASE_BREEDS, P);
    BREED_WEIGHT_KG.jackmix = 7.5;
    BREED_RECORDINGS.jackmix = ['terr', 1.04];
    BREED_DRIVES.jackmix = BREED_DRIVES.jack;
    BREED_GROUPS[0][1].push('jackmix');
  }
  /* toadstool collar */
  addItem('toadcol', 'neck', 'Toadstool collar', 15, [['#1f5a45'], ['#33527e'], ['#6b4a86']], (M, c) =>
    neckwear(M, (g, r) => {
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(r + 0.022, r + 0.022, 0.042, 40, 1, true),
        matte('#fff', {
          map: toadstoolTexture(c[0]),
          side: 2,
        }),
      );
      b.rotation.x = HALF_PI;
      g.add(b);
      for (const z of [-0.022, 0.022]) {
        g.add(torus(r + 0.022, 0.0045, matte('#c9443c'), 0, 0, z));
      }
      const d = cylinder(0.024, 0.024, 0.007, glossy('#e2b24a', 0.3), 0, -r - 0.035, 0.008, 20);
      d.rotation.x = HALF_PI;
      g.add(torus(0.01, 0.003, glossy('#e2b24a', 0.3), 0, -r - 0.012, 0.008), d);
    }),
  );
  /* the snail: a honey-bun shell on a padded saddle, and a sleepy hood */
  addItem('snailsh', 'back', 'Snail costume shell', 55, SNAIL_COLORS, (M, c) => {
    const s = M.Rb / 0.13;
    const R = 0.225 * clamp(s, 0.7, 1.7);
    const of = M.fl * 0.8 + 0.012;
    const g = new THREE.Group();
    const z = M.hz - M.L * 0.42;
    const N = 20;
    const K = 14;
    const len = M.L * 0.62;
    const v = [];
    const ix = [];
    const PZ = 5;
    const PA = 24;
    const pr = [];
    for (let i = 0; i < PZ; i++) {
      const row = [];
      for (let j = 0; j <= PA / 2; j++) {
        const a = (j / PA) * TAU;
        const o = [Math.sin(a) * 0.8, M.H + Math.cos(a) * 0.8, z + (i / (PZ - 1) - 0.5) * len];
        const h = M.surf(o, [-Math.sin(a), -Math.cos(a), 0]);
        row.push(
          h ? clamp(Math.hypot(h.x, h.y - M.H), M.Rb * 0.6, M.Rb * (j > PA * 0.27 ? 1.08 : 1.6)) : M.Rb,
        );
      }
      pr.push(row);
    }
    const rad = (a, dz) => {
      a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const f = clamp((dz / len + 0.5) * (PZ - 1), 0, PZ - 1.001);
      const i = f | 0;
      const g = clamp((a / TAU) * PA, 0, PA / 2 - 0.001);
      const j = g | 0;
      const A = pr[i];
      const B = pr[i + 1];
      return lerp(lerp(A[j], A[j + 1], g - j), lerp(B[j], B[j + 1], g - j), f - i) + of;
    };
    const r0 = rad(0, 0);
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= K; j++) {
        const u = (i / N) * 2 - 1;
        const k = (j / K) * 2 - 1;
        const a = u * 1.15 * Math.sqrt(1 - Math.abs(k) ** 3 * 0.75);
        const rr = rad(a, k * len * 0.5);
        v.push(Math.sin(a) * rr, Math.cos(a) * rr, k * len * 0.5);
      }
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < K; j++) {
        const p = i * (K + 1) + j;
        ix.push(p, p + K + 1, p + 1, p + 1, p + K + 1, p + K + 2);
      }
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    q.setIndex(ix);
    q.computeVertexNormals();
    g.add(
      new THREE.Mesh(
        q,
        matte(c[2], {
          side: 2,
        }),
      ),
    );
    const sg = new THREE.CylinderGeometry(1, 1, 0.055 * s, 48, 2, true);
    sg.rotateX(HALF_PI);
    {
      const p = sg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getX(i), p.getY(i));
        const rr = rad(a, p.getZ(i)) - 0.004;
        p.setXY(i, Math.sin(a) * rr, Math.cos(a) * rr);
      }
      sg.computeVertexNormals();
    }
    const sst = new THREE.Mesh(
      sg,
      matte(c[3], {
        side: 2,
      }),
    );
    const ed = [];
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * TAU;
      const k = clamp(Math.sin(t) * 1.25, -1, 1);
      const u = clamp(Math.cos(t) * 1.25, -1, 1);
      const a = u * 1.15 * Math.sqrt(1 - Math.abs(k) ** 3 * 0.75);
      const rr = rad(a, k * len * 0.5);
      ed.push(vec3(Math.sin(a) * rr, Math.cos(a) * rr, k * len * 0.5));
    }
    g.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ed.slice(0, 48), true), 90, 0.011 * s, 8, true),
        fabric(c[3]),
      ),
      sst,
    );
    const h = snailShellModel(R, c[0], c[1]);
    h.position.set(0, r0 + R * 0.74, -0.05);
    h.rotation.x = 0.1;
    g.add(h);
    g.position.set(0, M.H, z);
    return [['body', g]];
  });
  addItem('snailhd', 'hat', 'Snail costume hood', 35, SNAIL_COLORS, (M, c) => {
    const s = M.hs;
    const m = matte(c[2]);
    const g = group(hatDome(M, c[2], 0.78));
    const rm = torus(s * 0.75, s * 0.085, fabric(c[3]));
    rm.rotation.x = HALF_PI;
    g.add(rm);
    for (const k of [-1, 1]) {
      const cv = new THREE.CatmullRomCurve3([
        vec3(k * s * 0.24, s * 0.52, s * 0.1),
        vec3(k * s * 0.31, s * 0.84, s * 0.14),
        vec3(k * s * 0.47, s * 1.1, s * 0.1),
        vec3(k * s * 0.66, s * 1.24, s * 0.04),
      ]);
      g.add(
        new THREE.Mesh(new THREE.TubeGeometry(cv, 18, s * 0.06, 8), m),
        sphere(s * 0.125, matte(c[0]), k * s * 0.68, s * 1.25, s * 0.03, 1, 1, 1, 14),
      );
      /* sleepy stitched eyes */
      const e = torus(s * 0.075, s * 0.016, matte('#4a3428'), k * s * 0.24, s * 0.4, s * 0.57, Math.PI);
      e.rotation.set(-0.75, k * 0.3, Math.PI);
      g.add(e, sphere(s * 0.06, matte('#eaa08c'), k * s * 0.45, s * 0.28, s * 0.54, 1, 0.7, 0.35, 12));
    }
    return placeOnBack(M, g, -0.2);
  });
}
