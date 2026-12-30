/**
 * Helpers
 */
import * as THREE from 'three';
import { chance } from './units.js';
import { clock } from '../state/clock.js';

export const byId = (i) => document.getElementById(i);
export const vec3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const color = (h) => new THREE.Color(h);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;

export const smoothstep = (a, b, x) => {
  x = clamp((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

export const randomBetween = (a = 1, b = 0) => b + Math.random() * (a - b);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const ease = (r, dt) => 1 - Math.exp(-r * dt);
export const chancePerFrame = (p) => chance(p * clock.frameSeconds * 30);
export const perFrameBlend = (k) => 1 - (1 - k) ** (clock.frameSeconds * 30);

export const noise = (x, y, z) =>
  Math.sin(x * 1.7 + Math.sin(y * 2.3 + z)) *
  Math.sin(y * 1.9 + Math.sin(z * 1.3 + x * 0.7)) *
  Math.sin(z * 2.1 + Math.sin(x * 1.1 + y));

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  /* scripts run once per screen refresh, so anything they do per step is scaled to real time:
  FD seconds since the last step, CH(p) a chance and LP(k) a blend that were tuned at 30 steps a second */
  clock.frameSeconds = 1 / 30;
}
