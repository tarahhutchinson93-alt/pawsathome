/**
 * Small shape helpers
 */
import * as THREE from 'three';
import { clamp, vec3 } from '../core/helpers.js';
import { TAU } from '../core/units.js';

export const sphere = (r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 20) => {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), m);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  return o;
};

export const cylinder = (a, b, h, m, x = 0, y = 0, z = 0, seg = 24) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, seg), m);
  o.position.set(x, y, z);
  return o;
};

export const torus = (r, t, m, x = 0, y = 0, z = 0, arc = TAU) => {
  const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 36, arc), m);
  o.position.set(x, y, z);
  return o;
};

export function roundedBox(w, h, d, r, m, x = 0, y = 0, z = 0) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const a = w / 2 - r;
  const b = h / 2 - r;
  const s = new THREE.Shape();
  s.moveTo(-a, -b);
  s.lineTo(a, -b);
  s.lineTo(a, b);
  s.lineTo(-a, b);
  s.closePath();
  const s2 = new THREE.Shape();
  const q = r * 0.6;
  const A = w / 2 - r;
  const Bh = h / 2 - r;
  s2.moveTo(-A + q, -Bh);
  s2.lineTo(A - q, -Bh);
  s2.quadraticCurveTo(A, -Bh, A, -Bh + q);
  s2.lineTo(A, Bh - q);
  s2.quadraticCurveTo(A, Bh, A - q, Bh);
  s2.lineTo(-A + q, Bh);
  s2.quadraticCurveTo(-A, Bh, -A, Bh - q);
  s2.lineTo(-A, -Bh + q);
  s2.quadraticCurveTo(-A, -Bh, -A + q, -Bh);
  const g = new THREE.ExtrudeGeometry(A > q && Bh > q ? s2 : s, {
    depth: d - 2 * r,
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 4,
    curveSegments: 4,
  });
  g.translate(0, 0, -(d - 2 * r) / 2);
  {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const v = vec3(0, 0, 0);
    const X = w / 2 - r;
    const Y = h / 2 - r;
    const Z = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      v.set(v.x - clamp(v.x, -X, X), v.y - clamp(v.y, -Y, Y), v.z - clamp(v.z, -Z, Z));
      if (v.lengthSq() > 1e-9) {
        v.normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
    }
  }
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}

export const group = (...o) => {
  const g = new THREE.Group();
  if (o.length) {
    g.add(...o);
  }
  return g;
};

export const capGeometry = (r, a) => {
  const g = new THREE.SphereGeometry(r, 24, 12, 0, TAU, 0, a);
  g.rotateX(Math.PI / 2);
  return g;
};

export const heartShape = (s) => {
  const h = new THREE.Shape();
  h.moveTo(0, -0.9 * s);
  h.bezierCurveTo(-1.5 * s, 0.1 * s, -0.9 * s, 1.1 * s, 0, 0.4 * s);
  h.bezierCurveTo(0.9 * s, 1.1 * s, 1.5 * s, 0.1 * s, 0, -0.9 * s);
  return h;
};

export const starShape = (s, n = 5) => {
  const h = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n + Math.PI / 2;
    const r = i % 2 ? s * 0.5 : s;
    h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  h.closePath();
  return h;
};

export const extrude = (sh, d, m, b = 0.004) =>
  new THREE.Mesh(
    new THREE.ExtrudeGeometry(sh, {
      depth: d,
      bevelSize: b,
      bevelThickness: b,
      bevelSegments: 2,
      curveSegments: 14,
    }),
    m,
  );
