/** The line the zoo train runs on: straight past the animals, winding and climbing between them. */
import * as THREE from 'three';
import { ZOO, ZOO_X } from '../../config/zoo.js';
import { vec3 } from '../../core/helpers.js';

/** Where the line bends back and how high it climbs, midway between the exhibits. */
export const BENDS = {
  archWest: { x: -20.6, back: 1.1, rise: 0 },
  tunnel: { x: -12.5, back: 0.75, rise: 0 },
  flowers: { x: -4.7, back: 0.45, rise: 0 },
  bridge: { x: 4.6, back: 0.35, rise: 0.42 },
  village: { x: 12.4, back: 1.1, rise: 0 },
  hill: { x: 20.5, back: 0.9, rise: 0.34 },
};
const BEND_REACH = 1.75;
const LINE = { from: -38, to: 27.2, step: 0.5 };
const SAMPLES = 900;

const bump = (distance) =>
  Math.abs(distance) < BEND_REACH ? (1 + Math.cos((distance / BEND_REACH) * Math.PI)) / 2 : 0;

/** The height and depth of the rails at any `x`. */
export function railAt(x) {
  let back = 0;
  let rise = 0;
  for (const bend of Object.values(BENDS)) {
    const amount = bump(x - bend.x);
    back += bend.back * amount;
    rise += bend.rise * amount;
  }
  return vec3(x, rise, ZOO.railZ - back);
}

const points = [];
for (let x = LINE.from; x <= LINE.to; x += LINE.step) points.push(railAt(x));
const line = new THREE.CatmullRomCurve3(points);
line.arcLengthDivisions = SAMPLES;
export const LINE_LENGTH = line.getLength();

export const pointOnLine = (distance) => line.getPointAt(Math.min(1, Math.max(0, distance / LINE_LENGTH)));
export const directionOnLine = (distance) =>
  line.getTangentAt(Math.min(1, Math.max(0, distance / LINE_LENGTH)));

/** How far along the line a given `x` is. */
export function distanceAt(x) {
  let low = 0;
  let high = LINE_LENGTH;
  while (high - low > 0.01) {
    const middle = (low + high) / 2;
    if (pointOnLine(middle).x < x) low = middle;
    else high = middle;
  }
  return low;
}

export const STATIONS = {
  gate: distanceAt(ZOO_X.gate + 5.4),
  springs: distanceAt(LINE.to - 1.1),
};
export const END_OF_LINE = LINE.to;
