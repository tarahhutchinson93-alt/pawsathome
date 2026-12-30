import * as THREE from 'three';
import { clamp, smoothstep, vec3 } from '../../core/helpers.js';
import { BONE_NAMES } from './body-builder.js';

/** Skin weights, body regions, shading and fur length for every point. */
export function computeVertices(body) {
  // vertex data
  body.vertexCount = body.positions.length / 3;
  body.normals = new Float32Array(body.vertexCount * 3);
  body.colors = new Float32Array(body.vertexCount * 3);
  body.skinIndices = new Uint16Array(body.vertexCount * 4);
  body.skinWeights = new Float32Array(body.vertexCount * 4);
  body.regions = new Float32Array(body.vertexCount * 4);
  body.furLengths = new Float32Array(body.vertexCount);
  body.tagWeights = new Float32Array(body.vertexCount * 9);
  body.occlusion = new Float32Array(body.vertexCount);
  const e = 0.004;
  body.furLength = (body.isCat ? 0.034 : 0.038) * (body.shape.fur || 1);
  const p = vec3(0, 0, 0);
  const nn = vec3(0, 0, 0);
  const q = vec3(0, 0, 0);
  body.tags = ['body', 'neck', 'head', 'cheek', 'muz', 'ear', 'leg', 'paw', 'tail'];
  for (let i = 0; i < body.vertexCount; i++) {
    let x = body.positions[i * 3];
    let y = body.positions[i * 3 + 1];
    let z = body.positions[i * 3 + 2];
    for (let r = 0; r < 2; r++) {
      nn.set(
        body.distanceAt(x + e, y, z) - body.distanceAt(x - e, y, z),
        body.distanceAt(x, y + e, z) - body.distanceAt(x, y - e, z),
        body.distanceAt(x, y, z + e) - body.distanceAt(x, y, z - e),
      ).normalize();
      const f = body.distanceAt(x, y, z);
      if (r === 0) {
        const f2 = clamp(f, -0.01, 0.01);
        x -= nn.x * f2;
        y -= nn.y * f2;
        z -= nn.z * f2;
      }
    }
    body.positions[i * 3] = x;
    body.positions[i * 3 + 1] = y;
    body.positions[i * 3 + 2] = z;
    body.normals.set([nn.x, nn.y, nn.z], i * 3);
    let mn = 9;
    for (const d of body.partDistances) {
      mn = Math.min(mn, d);
    }
    const bw = new Float32Array(BONE_NAMES.length);
    const w = {};
    for (const t of body.tags) {
      w[t] = 0;
    }
    let tot = 0;
    let fr = 0;
    let rr = 0;
    body.parts.forEach((pr, j) => {
      const u = Math.exp(-(body.partDistances[j] - mn) / 0.03);
      bw[pr.bn] += u;
      const u2 = Math.exp(-(body.partDistances[j] - mn) / 0.02);
      w[pr.tag] += u2;
      tot += u2;
      if (pr.tag === 'leg' || pr.tag === 'paw') {
        if (BONE_NAMES[pr.bn][0] === 'f') {
          fr += u2;
        } else {
          rr += u2;
        }
      }
    });
    for (const t of body.tags) {
      w[t] /= tot;
    }
    fr /= tot;
    rr /= tot;
    const top = [...bw.keys()].sort((a, c) => bw[c] - bw[a]).slice(0, 4);
    const s = top.reduce((a, t) => a + bw[t], 0);
    top.forEach((t, j) => {
      body.skinIndices[i * 4 + j] = t;
      body.skinWeights[i * 4 + j] = bw[t] / s;
    });
    body.regions.set([w.body, fr, rr, w.neck + w.head + w.cheek + w.muz + w.ear], i * 4);
    p.set(x, y, z);
    q.set(
      (x - body.headCenter[0]) / body.headSize,
      (y - body.headCenter[1]) / body.headSize,
      (z - body.headCenter[2]) / body.headSize,
    );
    body.tags.forEach((t, j) => (body.tagWeights[i * 9 + j] = w[t]));
    {
      const f1 = body.distanceAt(x + nn.x * 0.05, y + nn.y * 0.05, z + nn.z * 0.05) / 0.05;
      const f2 = body.distanceAt(x + nn.x * 0.12, y + nn.y * 0.12, z + nn.z * 0.12) / 0.12;
      body.occlusion[i] = clamp(f1 * 0.4 + f2 * 0.6, 0, 1);
    }
    const de = Math.min(p.distanceTo(body.eyes[0]), p.distanceTo(body.eyes[1]));
    const dn = p.distanceTo(body.nose);
    body.furLengths[i] =
      body.furLength *
      (1 -
        0.55 * (w.head + w.cheek) * smoothstep(0, 0.7, q.z) -
        0.72 * w.muz -
        0.6 * w.paw -
        (0.35 + (body.isCat || body.shape.ear === 'up' ? 0.4 * clamp((body.shape.fur || 1) - 1, 0, 1) : 0)) *
          w.ear -
        (body.shape.curl ? 0 : 0.25 * w.leg)) *
      smoothstep(body.eyeRadius * 0.95, body.eyeRadius * 1.7, de) *
      smoothstep(body.headSize * 0.12, body.headSize * 0.3, dn);
    if (body.shape.ft) {
      const t = body.shape.ft;
      const G = (k, m) => (t[k] ? 1 + (t[k] - 1) * clamp(m, 0, 1) : 1);
      body.furLengths[i] = Math.min(
        0.105,
        body.furLengths[i] *
          G('ear', w.ear * 1.2) *
          G(
            'chest',
            (w.neck + w.body) *
              smoothstep(-0.1, 0.6, nn.z) *
              smoothstep(body.legHeight * 1.5, body.legHeight * 1.1, y),
          ) *
          G('belly', w.body * smoothstep(-0.1, -0.6, nn.y)) *
          G('leg', w.leg * smoothstep(0.35, -0.5, nn.z)) *
          G('tail', w.tail * smoothstep(-0.9, 0.1, -nn.y + 0.2)) *
          G('head', w.head * smoothstep(-0.2, 0.4, q.y)) *
          G('cheek', w.cheek) *
          G(
            'muz',
            w.muz *
              smoothstep(0.35, -0.3, q.y + 0.35) *
              smoothstep(body.headSize * 0.2, body.headSize * 0.42, dn),
          ) *
          G('brow', w.head * smoothstep(0.2, 0.1, Math.hypot(Math.abs(q.x) - 0.34, q.y - 0.42))),
      );
    }
  }
}

export function assembleGeometry(body) {
  body.geometry = new THREE.BufferGeometry();
  for (const [k, a, s] of [
    ['position', new Float32Array(body.positions), 3],
    ['normal', body.normals, 3],
    ['color', body.colors, 3],
    ['skinWeight', body.skinWeights, 4],
    ['reg', body.regions, 4],
    ['fur', body.furLengths, 1],
  ]) {
    body.geometry.setAttribute(k, new THREE.BufferAttribute(a, s));
  }
  body.geometry.setAttribute('skinIndex', new THREE.BufferAttribute(body.skinIndices, 4));
  body.geometry.setIndex(body.indices);
  body.geometry.boundingSphere = new THREE.Sphere(vec3(0, 0.5, 0), 3);
  body.lowVertices = [];
  for (let i = 0; i < body.vertexCount; i += 3) {
    if (body.regions[i * 4 + 1] + body.regions[i * 4 + 2] < 0.3) {
      body.lowVertices.push(i);
    }
  }
  const big = innerWidth > 760;
  const long = (body.shape.fur || 1) * Math.max(1, (body.shape.ft && body.shape.ft.chest) || 1) > 1.25;
  const SH = big ? (long ? 18 : 13) : long ? 14 : 11;
  body.shellGeometry = new THREE.InstancedBufferGeometry();
  for (const k in body.geometry.attributes) {
    body.shellGeometry.setAttribute(k, body.geometry.attributes[k]);
  }
  body.shellGeometry.setIndex(body.geometry.index);
  body.shellGeometry.instanceCount = SH;
  body.shellGeometry.boundingSphere = body.geometry.boundingSphere;
  body.shellGeometry.setAttribute(
    'shell',
    new THREE.InstancedBufferAttribute(new Float32Array([...Array(SH)].map((_, i) => (i + 1) / SH)), 1),
  );
}
