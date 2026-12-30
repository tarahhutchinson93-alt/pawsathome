/**
 * Softer, rounder wild and farm animals each part is a smooth blend of simple shapes with a short coat of real fuzz, the same idea the pets use
 */
import * as THREE from 'three';
import { clamp, color, ease, lerp, noise, randomBetween, smoothstep, vec3 } from '../core/helpers.js';
import { TAU, chance } from '../core/units.js';
import { animateCritter } from './small-wildlife.js';
import { NOISE_GLSL, baseMaterial, matte } from '../engine/materials.js';
import { cylinder, group, sphere } from '../engine/shapes.js';
import { clock } from '../state/clock.js';
import { view } from '../state/view.js';

export const scratchPoint = {};
export const fuzzMaterials = {};

export function fuzzMaterial(ct) {
  return (
    fuzzMaterials[ct] ||
    (fuzzMaterials[ct] = (() => {
      const m = new THREE.MeshLambertMaterial({
        vertexColors: true,
      });
      m.customProgramCacheKey = () => 'fuzz' + ct;
      m.onBeforeCompile = (s) => {
        s.vertexShader =
          'attribute float shell;attribute float fz;varying float vS;varying float vF;varying vec3 vP;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
 vS=shell;vF=fz;vP=position;transformed+=(normal*shell+vec3(0.,-.5,-.35)*shell*shell*${ct === 'wool' ? '.15' : '.8'})*fz;`,
          );
        s.fragmentShader =
          'varying float vS;varying float vF;varying vec3 vP;\n' +
          NOISE_GLSL +
          s.fragmentShader
            .replace(
              '#include <color_fragment>',
              `#include <color_fragment>
 if(vF<.0015)discard;${ct === 'wool' ? 'vec3 q=vP*70.+sin(vP.yzx*62.)*.8,c=floor(q),f=fract(q)-.5;float r=h31(c);if(vS>.3+r*.7||dot(f,f)>.66*(1.15-vS))discard;diffuseColor.rgb*=mix(.74,1.12,vS)*(.88+.22*h31(c+7.))*(1.06-.4*dot(f,f));' : 'vec3 q=vP*170.;q.z*=.6;vec3 c=floor(q),f=fract(q)-.5;float r=h31(c);if(vS>.3+r*.7||dot(f,f)>.72*(1.15-vS))discard;diffuseColor.rgb*=mix(.8,1.1,vS)*(.93+.12*h31(c+7.));'}`,
            )
            .replace(
              '#include <opaque_fragment>',
              'outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.6)*.3*vS;\n#include <opaque_fragment>',
            );
      };
      return m;
    })())
  );
}
/* P: shapes, e:[center,radii,turn] or c:[a,b,r1,r2]. col(p,n): color. o.f: fuzz length, o.h: grid, o.bump */

export /* P: shapes, e:[center,radii,turn] or c:[a,b,r1,r2]. col(p,n): color. o.f: fuzz length, o.h: grid, o.bump */
function softBody(key, P, col, o = {}) {
  let g = scratchPoint[key];
  if (!g) {
    const K = o.k || 0.03;
    const h = o.h || 0.02;
    const lo = [9, 9, 9];
    const hi = [-9, -9, -9];
    const Q = P.map((p) => {
      if (p.e) {
        const [c, r, t] = p.e;
        const m = Math.max(...r);
        for (let i = 0; i < 3; i++) {
          const x = t ? m : r[i];
          lo[i] = Math.min(lo[i], c[i] - x);
          hi[i] = Math.max(hi[i], c[i] + x);
        }
        return {
          c,
          r,
          s: t ? [Math.sin(-t[0]), Math.cos(-t[0]), Math.sin(-t[1]), Math.cos(-t[1])] : null,
        };
      }
      const [a, b, r1, r2] = p.c;
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], a[i] - r1, b[i] - r2);
        hi[i] = Math.max(hi[i], a[i] + r1, b[i] + r2);
      }
      return {
        a,
        b,
        r1,
        r2,
      };
    });
    const pad = (o.bump || 0) + K * 0.9 + h * 1.5;
    for (let i = 0; i < 3; i++) {
      lo[i] -= pad;
      hi[i] += pad;
    }
    const F = (x, y, z) => {
      let s = 0;
      for (const p of Q) {
        let d;
        if (p.c) {
          let X = x - p.c[0];
          let Y = y - p.c[1];
          let Z = z - p.c[2];
          if (p.s) {
            const [a, b, c, e] = p.s;
            let t = Y * b - Z * a;
            Z = Y * a + Z * b;
            Y = t;
            t = X * e - Y * c;
            Y = X * c + Y * e;
            X = t;
          }
          const a = X / p.r[0];
          const b = Y / p.r[1];
          const c = Z / p.r[2];
          const k0 = Math.hypot(a, b, c);
          const k1 = Math.hypot(a / p.r[0], b / p.r[1], c / p.r[2]);
          d = k1 < 1e-6 ? -Math.min(...p.r) : (k0 * (k0 - 1)) / k1;
        } else {
          const bx = p.b[0] - p.a[0];
          const by = p.b[1] - p.a[1];
          const bz = p.b[2] - p.a[2];
          const X = x - p.a[0];
          const Y = y - p.a[1];
          const Z = z - p.a[2];
          const t = clamp((X * bx + Y * by + Z * bz) / (bx * bx + by * by + bz * bz), 0, 1);
          d = Math.hypot(X - bx * t, Y - by * t, Z - bz * t) - lerp(p.r1, p.r2, t);
        }
        if (d < 0.3) {
          s += Math.exp(-d / K);
        }
      }
      let d = s > 0 ? -K * Math.log(s) : 0.3;
      if (o.bump) {
        d -= o.bump * noise(x * o.bf, y * o.bf, z * o.bf);
      }
      return d;
    };
    const N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1);
    const [nx, ny, nz] = N;
    const G = new Float32Array(nx * ny * nz);
    const id = (i, j, k) => i + nx * (j + ny * k);
    const pos = [];
    const idx = [];
    const vid = new Int32Array(G.length).fill(-1);
    const E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    for (let k = 0; k < nz; k++) {
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          G[id(i, j, k)] = F(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
        }
      }
    }
    for (let k = 0; k < nz - 1; k++) {
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const v = [];
          let m = 0;
          for (let c = 0; c < 8; c++) {
            v[c] = G[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
            if (v[c] < 0) {
              m |= 1 << c;
            }
          }
          if (!m || m === 255) {
            continue;
          }
          let a = 0;
          let b = 0;
          let c = 0;
          let n = 0;
          for (const [p, q] of E) {
            if (v[p] < 0 !== v[q] < 0) {
              const t = v[p] / (v[p] - v[q]);
              a += lerp(p & 1, q & 1, t);
              b += lerp((p >> 1) & 1, (q >> 1) & 1, t);
              c += lerp(p >> 2, q >> 2, t);
              n++;
            }
          }
          vid[id(i, j, k)] = pos.length / 3;
          pos.push(lo[0] + (i + a / n) * h, lo[1] + (j + b / n) * h, lo[2] + (k + c / n) * h);
        }
      }
    }
    const qd = (a, b, c, d, f) => (f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c));
    for (let k = 1; k < nz - 1; k++) {
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1; i < nx - 1; i++) {
          const s = G[id(i, j, k)] < 0;
          if (s !== G[id(i + 1, j, k)] < 0) {
            qd(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], s);
          }
          if (s !== G[id(i, j + 1, k)] < 0) {
            qd(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], s);
          }
          if (s !== G[id(i, j, k + 1)] < 0) {
            qd(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], s);
          }
        }
      }
    }
    const n = pos.length / 3;
    const nor = new Float32Array(n * 3);
    const cl = new Float32Array(n * 3);
    const fz = new Float32Array(n);
    const e = 0.004;
    const p = vec3(0, 0, 0);
    const nn = vec3(0, 0, 0);
    const q = color('#fff');
    for (let i = 0; i < n; i++) {
      let x = pos[i * 3];
      let y = pos[i * 3 + 1];
      let z = pos[i * 3 + 2];
      nn.set(
        F(x + e, y, z) - F(x - e, y, z),
        F(x, y + e, z) - F(x, y - e, z),
        F(x, y, z + e) - F(x, y, z - e),
      ).normalize();
      const f = clamp(F(x, y, z), -h * 0.5, h * 0.5);
      x -= nn.x * f;
      y -= nn.y * f;
      z -= nn.z * f;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      nor.set([nn.x, nn.y, nn.z], i * 3);
      p.set(x, y, z);
      const ao = clamp(F(x + nn.x * 0.07, y + nn.y * 0.07, z + nn.z * 0.07) / 0.07, 0, 1);
      const c = col(p, nn);
      q.set(Array.isArray(c) ? c[0] : c);
      if (Array.isArray(c)) {
        q.lerp(color(c[1]), clamp(c[2], 0, 1));
      }
      q.multiplyScalar(0.72 + 0.28 * ao);
      cl.set([q.r, q.g, q.b], i * 3);
      fz[i] = typeof o.f === 'function' ? o.f(p, nn) : (o.f ?? 0.012);
    }
    g = new THREE.BufferGeometry();
    for (const [k, a, s] of [
      ['position', new Float32Array(pos), 3],
      ['normal', nor, 3],
      ['color', cl, 3],
      ['fz', fz, 1],
    ]) {
      g.setAttribute(k, new THREE.BufferAttribute(a, s));
    }
    g.setIndex(idx);
    const sg = new THREE.InstancedBufferGeometry();
    for (const k in g.attributes) {
      sg.setAttribute(k, g.attributes[k]);
    }
    sg.setIndex(g.index);
    const S0 = o.wool ? (view.width > 760 ? 10 : 6) : view.width > 760 ? 7 : 4;
    sg.instanceCount = S0;
    sg.setAttribute(
      'shell',
      new THREE.InstancedBufferAttribute(new Float32Array([...Array(S0)].map((_, i) => (i + 1) / S0)), 1),
    );
    g.computeBoundingSphere();
    sg.boundingSphere = g.boundingSphere;
    g.sg = sg;
    g.F = F;
    scratchPoint[key] = g;
  }
  const b = new THREE.Mesh(g, baseMaterial);
  const s = new THREE.Mesh(g.sg, fuzzMaterial(o.wool ? 'wool' : 'hair'));
  s.castShadow = null;
  b.castShadow = true;
  b.receiveShadow = true;
  const G1 = group(b, s);
  G1.F = g.F;
  return G1;
}

export const attachToSurface = (F, x, y, z, dp) => {
  if (!F) {
    return [x, y, z];
  }
  const e = 0.003;
  for (let i = 0; i < 14; i++) {
    const f = F(x, y, z) + dp;
    const a = F(x + e, y, z) - F(x - e, y, z);
    const b = F(x, y + e, z) - F(x, y - e, z);
    const c = F(x, y, z + e) - F(x, y, z - e);
    const m = Math.hypot(a, b, c) || 1;
    x -= (a / m) * f * 0.8;
    y -= (b / m) * f * 0.8;
    z -= (c / m) * f * 0.8;
    if (Math.abs(f) < 0.0008) {
      break;
    }
  }
  return [x, y, z];
};

export /* the big shiny eyes, a lid of lashes, and a warm rim */
const bigEye = (g, r, x, y, z, o = {}) => {
  const F = g.children.find((c) => c.F);
  [x, y, z] = attachToSurface(F && F.F, x, y, z, r * (o.dp ?? 0.12));
  for (const s of [-1, 1]) {
    const e = group(
      sphere(
        r,
        new THREE.MeshStandardMaterial({
          color: o.c || '#1d1310',
          roughness: 0.08,
          envMapIntensity: 0.9,
        }),
        0,
        0,
        0,
        1,
        1.12,
        0.8,
        20,
      ),
      sphere(
        r * 0.34,
        new THREE.MeshBasicMaterial({
          color: '#fff',
        }),
        r * 0.3,
        r * 0.45,
        r * 0.62,
        1,
        1,
        0.6,
        10,
      ),
      sphere(
        r * 0.16,
        new THREE.MeshBasicMaterial({
          color: '#ffffff',
        }),
        -r * 0.32,
        -r * 0.32,
        r * 0.7,
        1,
        1,
        0.6,
        8,
      ),
    );
    if (o.iris) {
      e.add(
        sphere(
          r * 0.93,
          new THREE.MeshStandardMaterial({
            color: o.iris,
            roughness: 0.2,
          }),
          0,
          -r * 0.1,
          r * 0.09,
          0.9,
          0.95,
          0.78,
          16,
        ),
        sphere(r * 0.68, matte('#120b09'), 0, 0, r * 0.28, 0.9, 1, 0.7, 14),
      );
    }
    if (o.lash) {
      for (let i = 0; i < 3; i++) {
        const l = cylinder(
          r * 0.035,
          r * 0.07,
          r * 0.7,
          matte('#241713'),
          s * (r * 0.55 + i * r * 0.28),
          r * (1.05 - i * 0.24),
          r * 0.25,
          5,
        );
        l.rotation.set(0.5, 0, -s * (0.45 + i * 0.38));
        e.add(l);
      }
    }
    e.position.set(s * x, y, z);
    e.rotation.y = s * (o.t ?? 0.75);
    g.add(e);
  }
};

export const softEar = (g, key, x, y, z, l, w, c, ci, rz, rx = 0, o = {}) => {
  const out = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.add(
      softBody(
        'ear' + key,
        [
          {
            e: [
              [0, l * 0.5, 0],
              [w, l * 0.56, w * 0.34],
            ],
          },
          {
            c: [[0, 0, 0], [0, l * 0.3, 0], w * 0.5, w * 0.7],
          },
        ],
        (p) => c,
        {
          h: Math.min(0.014, w * 0.32),
          k: 0.012,
          f: 0.007,
        },
      ),
      sphere(1, matte(ci), 0, l * 0.5, w * 0.26, w * 0.66, l * 0.42, w * 0.24, 14),
    );
    e.position.set(s * x, y, z);
    e.rotation.set(rx, o.ry ? s * o.ry : 0, -s * rz);
    g.add(e);
    out.push(e);
  }
  return out;
};

/* a leg that bends at the knee: k gives thigh and shin lengths */ export const softLeg = (
  key,
  h,
  r,
  c,
  o = {},
) => {
  const L = new THREE.Group();
  const kn = new THREE.Group();
  const a = h * (o.kn || 0.5);
  const b = h - a;
  const z = o.z || 0;
  L.add(
    softBody(
      'lu' + key,
      [
        {
          c: [[0, 0.01, 0], [0, -a, z], r * 1.55, r * 0.95],
        },
        {
          e: [
            [0, -a * 0.1, o.bz || 0],
            [r * (o.th || 1.5), a * 0.5, r * (o.th || 1.5) * 1.25],
          ],
        },
      ],
      () => c,
      {
        h: 0.017,
        k: 0.02,
        f: o.f ?? 0.009,
        wool: o.wool,
      },
    ),
  );
  kn.add(
    softBody(
      'll' + key,
      [
        {
          c: [[0, 0, 0], [0, -b + 0.03, -z], r * 0.95, r * 0.86],
        },
      ],
      (p) => [c, o.c2 || c, smoothstep(-b * 0.15, -b * 0.7, p.y)],
      {
        h: 0.014,
        k: 0.016,
        f: o.f2 ?? 0.006,
      },
    ),
  );
  const hf = matte(o.hoof || '#3a2b26');
  if (o.split !== 0) {
    for (const s of [-1, 1]) {
      const t = sphere(1, hf, s * r * 0.42, -b + 0.022, -z + r * 0.25, r * 0.62, 0.034, r * 1.15, 12);
      kn.add(t);
    }
  } else {
    kn.add(sphere(1, hf, 0, -b + 0.02, -z + r * 0.1, r * 1.05, 0.03, r * 1.2, 14));
  }
  kn.position.set(0, -a, z);
  L.add(kn);
  L.userData.kn = kn;
  return L;
};

export const createLegs = (G, key, F, B, o) => {
  const L = [];
  for (const [x, z, f] of [
    [-B[0], B[1], 0],
    [F[0], F[1], 1],
    [B[0], B[1], 0],
    [-F[0], F[1], 1],
  ]) {
    const l = softLeg(key + (f ? 'f' : 'b'), o.h, o.r * (f ? 0.92 : 1), o.c, {
      ...o,
      z: f ? 0 : (o.bz ?? -0.03),
      th: f ? 1.25 : o.th || 1.75,
    });
    l.position.set(x, o.h, z);
    G.add(l);
    L.push(l);
  }
  G.userData.walk4 = L;
  G.userData.lh = o.h;
  return L;
};

/** Runs once at start-up, in the order listed in app/features.js. */
function extendAnimateCritter(base) {
  return function (o, dt) {
    const u = o.userData;
    if (!u.walk4) {
      return base(o, dt);
    }
    if (dt <= 0) {
      return;
    }
    const L = u.lp || (u.lp = [o.position.x, o.position.z, 0, 0]);
    const v = Math.min(4, Math.hypot(o.position.x - L[0], o.position.z - L[1]) / dt);
    L[2] = lerp(L[2], v, ease(10, dt));
    L[0] = o.position.x;
    L[1] = o.position.z;
    const s = L[2] / (o.scale.x || 1);
    const h = u.lh;
    const go = clamp(s * 5, 0, 1);
    const run = smoothstep(1.1, 2, s);
    const A = clamp(0.2 + s * 0.3, 0, 0.62) * go;
    const st = 4 * h * Math.sin(Math.max(0.12, A));
    L[3] += dt * TAU * Math.min(3.2, (s / st) * 0.62) * go;
    u.walk4.forEach((l, i) => {
      const p = L[3] - TAU * (run > 0.5 ? [0, 0.55, 0.12, 0.45][i] : [0, 0.25, 0.5, 0.75][i]);
      const sw = Math.max(0, -Math.cos(p));
      l.rotation.x = Math.sin(p) * A;
      l.userData.kn.rotation.x = lerp(
        l.userData.kn.rotation.x,
        (i % 2 ? 1.15 : 0.95) * sw * sw * go * clamp(0.45 + s * 0.4, 0, 1.1),
        ease(18, dt),
      );
    });
    u.bob.position.y =
      (u.by || 0) +
      Math.abs(Math.sin(L[3])) * h * 0.03 * go +
      Math.sin(clock.now * 1.6 + (u.sd || 0)) * 0.0025;
    u.bob.rotation.z = Math.sin(L[3]) * 0.022 * go;
    if (u.hd) {
      u.hd.rotation.x = -u.head.rotation.x * (u.hk ?? 0.4) + Math.sin(L[3] * 2) * 0.05 * go;
    }
    if (u.ears) {
      u.et = (u.et || randomBetween(4)) - dt;
      if (u.et < -0.35) {
        u.et = randomBetween(5, 1.4);
      }
      u.ears.forEach((e, i) => {
        const b = e.userData.b ?? (e.userData.b = e.rotation.z);
        e.rotation.z = b + (u.et < 0 && i === (u.ei || 0) ? Math.sin(u.et * 36) * 0.22 : 0);
      });
      if (u.et > 0 && chance(dt)) {
        u.ei = (Math.random() * 2) | 0;
      }
    }
  };
}

export function setup() {
  /* legs for these: four beats, knees fold as each foot swings */
  animateCritter.extend(extendAnimateCritter);
}
