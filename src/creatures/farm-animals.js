/**
 * Farm and mountain animals
 */
import * as THREE from 'three';
import { beadEye, colorJitter, loftBody } from './small-wildlife.js';
import { matte } from '../engine/materials.js';
import { cylinder, group, roundedBox, sphere } from '../engine/shapes.js';

export const shinyEyes = (b, r, x, y, z) => {
  for (const s of [-1, 1]) {
    b.add(...beadEye(r, s * x, y, z));
  }
};

export const fourLegs = (rings, col, legs, o = {}) => {
  const G = new THREE.Group();
  const b = new THREE.Group();
  const L = [];
  b.add(loftBody(rings, col, o.seg || 18, o.n || 34));
  G.add(b);
  const m = matte(o.lc || '#6b4a30');
  const ft = matte(o.hoof || '#2f2622');
  for (const [x, z, h, r] of legs) {
    for (const s of [-1, 1]) {
      const l = new THREE.Group();
      l.add(
        cylinder(r * 1.25, r * 0.75, h * 0.52, m, 0, -h * 0.26, 0, 10),
        cylinder(r * 0.72, r * 0.62, h * 0.44, matte(o.lc2 || o.lc || '#6b4a30'), 0, -h * 0.7, 0, 10),
        cylinder(r * 0.72, r * 0.92, h * 0.1, ft, 0, -h * 0.95, 0, 10),
      );
      l.position.set(s * x, h, z);
      G.add(l);
      L.push(l);
    }
  }
  G.userData.legs = [L[0], L[1], L[3], L[2]];
  G.userData.bob = b;
  G.userData.big = 1;
  return [G, b];
};

export const earPair = (x, y, z, l, w, c, ci, rz, rx = 0) => {
  const g = group(
    sphere(1, matte(c), 0, l * 0.5, 0, w, l * 0.55, w * 0.35, 12),
    sphere(1, matte(ci), 0, l * 0.5, w * 0.2, w * 0.66, l * 0.42, w * 0.24, 10),
  );
  g.position.set(x, y, z);
  g.rotation.set(rx, 0, rz);
  return g;
};

export function rabbitModel() {
  const F = '#b59a7c';
  const W = '#f7efe2';
  const [G, b] = fourLegs(
    [
      [0, 0.09, -0.13, 0.02, 0.02],
      [0, 0.1, -0.11, 0.06, 0.06],
      [0, 0.115, -0.05, 0.074, 0.075],
      [0, 0.11, 0.02, 0.06, 0.062],
      [0, 0.13, 0.06, 0.042, 0.045],
      [0, 0.17, 0.085, 0.046, 0.046],
      [0, 0.165, 0.125, 0.032, 0.031],
      [0, 0.158, 0.142, 0.008, 0.008],
    ],
    (u, s, p) => (s < -0.5 ? W : colorJitter(p, 60) > 0.2 ? '#a3876a' : F),
    [
      [0.045, -0.06, 0.07, 0.018],
      [0.03, 0.045, 0.08, 0.013],
    ],
    {
      lc: F,
    },
  );
  for (const s of [-1, 1]) {
    b.add(earPair(s * 0.022, 0.2, 0.075, 0.15, 0.022, F, '#eebfb0', -s * 0.16, -0.25));
  }
  b.add(
    sphere(0.03, matte(W), 0, 0.12, -0.14, 1, 1, 0.9, 10),
    sphere(0.007, matte('#d98a86'), 0, 0.166, 0.144, 1.2, 0.8, 1, 8),
  );
  shinyEyes(b, 0.0098, 0.036, 0.182, 0.105);
  G.scale.setScalar(1.35);
  return G;
}

export function marmotModel() {
  const F = '#9a7248';
  const D = '#5f4530';
  const G = new THREE.Group();
  const b = new THREE.Group();
  b.add(
    loftBody(
      [
        [0, 0.0, -0.02, 0.02, 0.02],
        [0, 0.03, 0, 0.1, 0.095],
        [0, 0.13, 0.0, 0.11, 0.1],
        [0, 0.24, 0.0, 0.08, 0.075],
        [0, 0.31, 0.015, 0.062, 0.06],
        [0, 0.36, 0.03, 0.058, 0.055],
        [0, 0.39, 0.02, 0.02, 0.02],
      ].map((r) => r),
      (u, s, p) => (p.z > 0.045 && u < 0.6 ? '#d9b886' : colorJitter(p, 50) > 0.2 ? D : F),
      18,
      30,
    ),
    sphere(0.045, matte('#efe0c6'), 0, 0.335, 0.075, 1, 0.75, 0.8, 12),
    sphere(0.014, matte('#241a16'), 0, 0.35, 0.108, 1.2, 0.8, 0.8, 8),
  );
  shinyEyes(b, 0.0105, 0.036, 0.372, 0.07);
  for (const s of [-1, 1]) {
    b.add(
      sphere(0.018, matte(D), s * 0.05, 0.4, 0.005, 1, 1, 0.6, 8),
      sphere(0.022, matte(D), s * 0.075, 0.2, 0.075, 0.8, 0.8, 1.6, 10),
      sphere(0.026, matte(D), s * 0.06, 0.02, 0.09, 1, 0.5, 1.5, 10),
    );
    b.add(roundedBox(0.012, 0.02, 0.006, 0.002, matte('#fffaf0'), s * 0.007, 0.312, 0.108));
  }
  G.add(b);
  G.userData.bob = b;
  return G;
}

export function eagleModel() {
  const G = new THREE.Group();
  const D = '#4a3526';
  const w = [];
  G.add(
    loftBody(
      [
        [0, 0, -0.42, 0.09, 0.01],
        [0, 0, -0.28, 0.05, 0.02],
        [0, 0, -0.1, 0.07, 0.06],
        [0, 0, 0.1, 0.06, 0.06],
        [0, 0.02, 0.2, 0.04, 0.045],
        [0, 0.02, 0.27, 0.02, 0.02],
      ],
      (u) => (u > 0.75 ? '#fbf6ea' : u < 0.2 ? '#fbf6ea' : D),
      12,
      20,
    ),
  );
  for (const s of [-1, 1]) {
    const q = new THREE.Group();
    q.add(
      loftBody(
        [
          [s * 0.03, 0, 0, 0.02, 0.1],
          [s * 0.3, 0.03, 0.02, 0.016, 0.11],
          [s * 0.62, 0.05, -0.04, 0.01, 0.08],
          [s * 0.86, 0.09, -0.12, 0.004, 0.03],
        ].map((r) => [r[0], r[1], r[2], r[4], 0.012]),
        () => D,
        10,
        16,
      ),
    );
    q.userData.s = s;
    G.add(q);
    w.push(q);
  }
  G.userData.wg = w;
  return G;
}
