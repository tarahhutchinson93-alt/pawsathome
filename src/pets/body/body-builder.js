/**
 * Body from blended shapes, turned into one skinned mesh
 */
import * as THREE from 'three';
import { clamp, color, lerp, noise, smoothstep, vec3 } from '../../core/helpers.js';
import { addEars, addHead, addLegs, addTail, addTorso, measureBody } from './body-parts.js';
import { findFeatures, measureField, traceSurface } from './body-surface.js';
import { assembleGeometry, computeVertices } from './body-vertices.js';
import { BREEDS, mixColor } from '../breeds/base-breeds.js';
import { NUMBERS_PER_DAB, dabAmount, markingPoint } from '../breeds/painted-markings.js';
import { seniorLevel, stageOf } from '../growth/life-stages.js';
import { lookalikeBody } from '../lookalike/lookalike-breed.js';

export const BONE_NAMES = [
  'body',
  'chest',
  'neck',
  'head',
  'earL',
  'earR',
  't0',
  't1',
  't2',
  'fLu',
  'fLl',
  'fLp',
  'fRu',
  'fRl',
  'fRp',
  'rLu',
  'rLl',
  'rLp',
  'rRu',
  'rRl',
  'rRp',
  'rLt',
  'rRt',
];

export const BONE_PARENTS = {
  chest: 'body',
  neck: 'chest',
  head: 'neck',
  earL: 'head',
  earR: 'head',
  t0: 'body',
  t1: 't0',
  t2: 't1',
  fLu: 'chest',
  fLl: 'fLu',
  fLp: 'fLl',
  fRu: 'chest',
  fRl: 'fRu',
  fRp: 'fRl',
  rLu: 'body',
  rLl: 'rLu',
  rLp: 'rLl',
  rRu: 'body',
  rRl: 'rRu',
  rRp: 'rRl',
  rLt: 'rLp',
  rRt: 'rRp',
};

export const geometryCache = {};

export /* four life stages: baby, young, adult, senior. Same breed, different proportions */
const STAGE_PROPORTIONS = {
  H: [1, 1.13, 1.25, 1.2],
  L: [1, 1.07, 1.14, 1.15],
  hs: [1.03, 0.955, 0.895, 0.9],
  sn: [0.94, 1.16, 1.38, 1.4],
  R: [1.03, 0.96, 1, 1.06],
  eye: [1.05, 0.95, 0.87, 0.82],
  nk: [0, 0.02, 0.045, 0.02],
  wa: [1, 0.93, 0.885, 1.03],
};

export function applyStageShape(id, st) {
  const b = BREEDS[id];
  const c = b.k === 'cat';
  const o = Object.create(b);
  o.H = (b.H || (c ? 0.37 : 0.4)) * STAGE_PROPORTIONS.H[st];
  o.L = (b.L || 0.5) * STAGE_PROPORTIONS.L[st];
  o.hs = (b.hs || 1) * STAGE_PROPORTIONS.hs[st];
  o.sn = (b.sn || 1) * lerp(1, STAGE_PROPORTIONS.sn[st], smoothstep(0.4, 0.8, b.sn || 1));
  o.R = (b.R || 1) * STAGE_PROPORTIONS.R[st];
  o.eyeK = STAGE_PROPORTIONS.eye[st];
  o.nk = STAGE_PROPORTIONS.nk[st];
  o.wa = STAGE_PROPORTIONS.wa[st];
  if (st === 3) {
    o.paint = function (c1, p, n, q, w) {
      b.paint.call(o, c1, p, n, q, w);
      /* silver spreads from the chin and brows, up the face, then through the coat */
      const g = ((this && this.gl) || 1) / 4;
      const N = noise(p.x * 42, p.y * 42, p.z * 42);
      const br = smoothstep(0.26, 0.1, Math.hypot(Math.abs(q.x) - 0.42, (q.y - 0.2) * 0.8));
      const mask =
        smoothstep(0.95 + 0.1 * N, 0.35, Math.hypot(q.x * 0.9, q.y + 0.25)) * smoothstep(-0.1, 0.4, q.z);
      mixColor(
        c1,
        '#efece8',
        clamp(
          w.muz * (0.62 + 0.33 * g) +
            w.cheek * (0.3 + 0.5 * g) * smoothstep(0.2 + 0.3 * g, -0.4, q.y) +
            w.head * (br * (0.5 + 0.4 * g) + mask * g * 0.75),
          0,
          0.95,
        ) *
          (0.78 + 0.22 * N),
      );
      mixColor(
        c1,
        '#dedbd6',
        (w.paw * 0.55 +
          w.leg * 0.3 * smoothstep(0.3, 0.05, p.y) +
          (w.neck + w.body) * smoothstep(0.2, 0.8, n.z) * 0.5 +
          w.ear * 0.25) *
          g *
          (0.7 + 0.3 * N),
      );
      mixColor(
        c1,
        '#d8d5d0',
        (w.body + w.neck + w.tail + w.leg) *
          g *
          0.36 *
          smoothstep(-0.1, 0.45, noise(p.x * 105, p.y * 95, p.z * 100)),
      );
      const l = c1.r * 0.3 + c1.g * 0.59 + c1.b * 0.11;
      const k = 0.1 + 0.16 * g;
      c1.r = lerp(c1.r, l, k);
      c1.g = lerp(c1.g, l, k);
      c1.b = lerp(c1.b, l, k);
    };
  }
  return o;
}

export const bodyCacheKey = (id, st) => id + '@' + st;

export /* paint the coat. The breed's painter is a chain of blends, so painting once from black and once
from white tells us exactly how much of the main color shows at every point */
const isHexColor = (c) => /^#[0-9a-f]{6}$/i.test(c || '');

export const scratchColorA = new THREE.Color();
export const scratchColorB = new THREE.Color();

export function applyCoatColors(M, coat) {
  const b = M.b;
  const G = M.g;
  const P = G.attributes.position;
  const Nn = G.attributes.normal;
  const A = G.attributes.color.array;
  const n = P.count;
  const p = vec3(0, 0, 0);
  const nn = vec3(0, 0, 0);
  const q = vec3(0, 0, 0);
  const w = {};
  const main = color(coat && isHexColor(coat.f) ? coat.f : b.c);
  const mk = coat && isHexColor(coat.m) ? color(coat.m) : null;
  const cus = !!coat;
  const at = (p, n, q, w, out) => {
    if (!cus) {
      out.copy(main);
      b.paint(out, p, n, q, w);
      return;
    }
    scratchColorA.setRGB(0, 0, 0);
    scratchColorB.setRGB(1, 1, 1);
    b.paint(scratchColorA, p, n, q, w);
    b.paint(scratchColorB, p, n, q, w);
    const a = clamp(scratchColorB.g - scratchColorA.g, 0, 1);
    if (mk) {
      out.copy(mk).multiplyScalar(1 - a);
    } else {
      out.copy(scratchColorA);
    }
    out.r += main.r * a;
    out.g += main.g * a;
    out.b += main.b * a;
  };
  const c = new THREE.Color();
  const sp = b.pic;
  const Dq = sp && sp.d && sp.d.length ? sp.d : null;
  const Dc = Dq && sp.dc.map(color);
  const mp = vec3(0, 0, 0);
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(P, i);
    nn.fromBufferAttribute(Nn, i);
    q.set((p.x - M.hc[0]) / M.hs, (p.y - M.hc[1]) / M.hs, (p.z - M.hc[2]) / M.hs);
    for (let j = 0; j < 9; j++) {
      w[M.tags[j]] = M.tw[i * 9 + j];
    }
    at(p, nn, q, w, c);
    if (Dq) {
      markingPoint(M, p, w.head + w.cheek + w.muz + w.ear, mp);
      const bx = c.clone();
      for (let d = 0; d < Dq.length; d += NUMBERS_PER_DAB) {
        const k = dabAmount(Dq, d, mp);
        if (k > 0) {
          c.lerp(Dq[d + 5] < 0 ? bx : Dc[Dq[d + 5]], k);
        }
      }
    }
    // real coats are never one flat color: darker along the back, paler underneath, a little uneven
    c.multiplyScalar(
      1 +
        0.055 * noise(p.x * 9, p.y * 8, p.z * 7) -
        0.1 * smoothstep(0.45, 0.95, nn.y) * (w.body + w.neck * 0.6 + w.tail * 0.4) +
        0.05 * smoothstep(-0.2, -0.8, nn.y) * w.body,
    );
    if ((M.cat || b.ear === 'up') && w.ear > 0.4) {
      mixColor(
        c,
        '#e8a898',
        smoothstep(0.35, 0.8, nn.z) *
          smoothstep(0.62, 0.8, q.y) *
          smoothstep(1.32 * M.eL, 1.05 * M.eL, q.y) *
          smoothstep(0.22, 0.12, Math.abs(Math.abs(q.x) - 0.64)) *
          w.ear *
          (b.inP || 1),
      );
    }
    c.multiplyScalar(lerp(0.6, 1.02, M.aoA[i]) * lerp(0.9, 1, smoothstep(-1, 0.2, nn.y)));
    A[i * 3] = c.r;
    A[i * 3 + 1] = c.g;
    A[i * 3 + 2] = c.b;
  }
  G.attributes.color.needsUpdate = true;
  return M.eyes.map((y) => {
    const c = new THREE.Color();
    const pp = y.clone().add(vec3(0, M.er * 0.9, 0));
    for (const t of M.tags) {
      w[t] = 0;
    }
    w.head = 1;
    at(pp, vec3(0, 0.3, 0.9), vec3((pp.x - M.hc[0]) / M.hs, (pp.y - M.hc[1]) / M.hs, 0.8), w, c);
    return c;
  });
}

export const dyedBodies = {};

export function bodyFor(d) {
  const pc = d.breed.startsWith('pic:');
  const M = buildBreed(pc ? lookalikeBody(d.breed) : d.breed, stageOf(d));
  const o0 = d.coat;
  const o = o0 && (isHexColor(o0.f) || isHexColor(o0.m)) ? o0 : null;
  const gl = M.st === 3 ? seniorLevel(d) : 0;
  if (!o && !pc && gl < 2) {
    return M;
  }
  const k = bodyCacheKey(d.breed, M.st) + ((o && o.f) || '') + ((o && o.m) || '') + (gl ? 'g' + gl : '');
  if (dyedBodies[k]) {
    return dyedBodies[k];
  }
  const g = new THREE.BufferGeometry();
  const sg = new THREE.InstancedBufferGeometry();
  for (const a in M.g.attributes) {
    g.setAttribute(
      a,
      a === 'color'
        ? new THREE.BufferAttribute(new Float32Array(M.g.attributes.color.array.length), 3)
        : M.g.attributes[a],
    );
  }
  g.setIndex(M.g.index);
  g.boundingSphere = M.g.boundingSphere;
  for (const a in g.attributes) {
    sg.setAttribute(a, g.attributes[a]);
  }
  sg.setIndex(g.index);
  sg.setAttribute('shell', M.sg.attributes.shell);
  sg.instanceCount = M.sg.instanceCount;
  sg.boundingSphere = g.boundingSphere;
  const N = Object.assign({}, M, {
    g,
    sg,
  });
  N.dk = k;
  if (pc) {
    N.b = applyStageShape(d.breed, M.st);
  }
  if (gl) {
    N.b = Object.create(N.b);
    N.b.gl = gl;
  }
  N.lid = applyCoatColors(N, o);
  return (dyedBodies[k] = N);
}

export function buildBreed(id, st = 0) {
  const body = {
    id,
    stage: st,
  };
  if (geometryCache[bodyCacheKey(body.id, body.stage)]) {
    return geometryCache[bodyCacheKey(body.id, body.stage)];
  }
  measureBody(body);
  addTorso(body);
  addHead(body);
  addEars(body);
  addLegs(body);
  addTail(body);
  measureField(body);
  traceSurface(body);
  findFeatures(body);
  computeVertices(body);
  assembleGeometry(body);
  const nk = [0, body.legHeight + 0.17, body.chestZ + 0.035];
  const nd = vec3(
    0,
    body.headCenter[1] - 0.08 - body.legHeight - 0.1,
    body.headCenter[2] - 0.05 - body.chestZ,
  ).normalize();
  const leg = (u, l, p) => {
    const A = (a, b) => Math.atan2(a[2] - b[2], a[1] - b[1]);
    const D = (a, b) => Math.hypot(b[1] - a[1], b[2] - a[2]);
    return {
      a: D(body.joints[u], body.joints[l]),
      b: D(body.joints[l], body.joints[p]),
      u0: A(body.joints[u], body.joints[l]),
      l0: A(body.joints[l], body.joints[p]),
    };
  };
  const LG = [leg('fLu', 'fLl', 'fLp'), leg('rLu', 'rLl', 'rLp')];
  LG[1].m = Math.hypot(body.joints.rLp[1] - 0.05, body.joints.rLt[2] - body.joints.rLp[2]);
  LG[1].p0 = Math.atan2(body.joints.rLt[2] - body.joints.rLp[2], body.joints.rLp[1] - 0.05);
  LG[1].fz = body.joints.rLt[2] - body.joints.rLu[2];
  const M0 = {
    low: body.lowVertices,
    st: body.stage,
    b: body.shape,
    tw: body.tagWeights,
    aoA: body.occlusion,
    tags: body.tags,
    eL: body.earLength,
    leg: LG,
    pw: body.pawWidth,
    g: body.geometry,
    sg: body.shellGeometry,
    B: body.joints,
    cat: body.isCat,
    H: body.legHeight,
    L: body.length,
    Rb: body.radius,
    hs: body.headSize,
    hc: body.headCenter,
    hq: body.headPoint,
    hz: body.chestZ,
    rz: body.rumpZ,
    surf: body.findSurface,
    out: body.findExit,
    eyes: body.eyes,
    er: body.eyeRadius,
    nose: body.nose,
    fl: body.furLength,
    sn: body.snoutLength,
    sw: body.snoutWidth,
    nk,
    nd,
    neckR: body.findExit(nk, [1, 0, 0]),
  };
  M0.lid = applyCoatColors(M0, null);
  return (geometryCache[bodyCacheKey(body.id, body.stage)] = M0);
}
