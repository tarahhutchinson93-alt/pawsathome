/**
 * Personal space: pets plan around each other instead of bumping
 */
import { extensible } from '../../core/extensible.js';
import { clamp, randomBetween } from '../../core/helpers.js';
import { TAU } from '../../core/units.js';
import { pets } from '../../game/session.js';
import {
  blocked,
  findRoute,
  freeCell,
  hasClearLine,
  navGrid,
  strollBounds,
} from '../../house/pathfinding.js';
import { inMiddle, stageNow } from '../behavior/decisions.js';
import { Pet } from '../pet.js';
import { clock } from '../../state/clock.js';
import { isPetFree } from '../social/together.js';

export let walkDirectly;
export const nearbyPets = (p) =>
  pets.filter((other) => other !== p && other.root.visible && other.pos.y < 0.3);

export function freeSpot(p, x, z, ring) {
  const B = strollBounds(x);
  const O = nearbyPets(p);
  const mid0 = !!stageNow();
  const sc = (a, b) =>
    O.reduce(
      (m, other) =>
        Math.min(
          m,
          Math.hypot(a - other.pos.x, b - other.pos.z),
          other.activity === 'walk' && other.to ? Math.hypot(a - other.to.x, b - other.to.z) : 9,
        ),
      2.2,
    ) - (mid0 && inMiddle(a, b) ? 2 : 0);
  let best = freeCell(x, z);
  let bs = sc(...best);
  for (let i = 0; i < 26 && bs < 1.3; i++) {
    let a;
    let b;
    if (ring) {
      const t = randomBetween(TAU);
      a = ring.x + Math.cos(t) * 1.4;
      b = ring.z + Math.sin(t) * 1.1;
    } else if (i < 12) {
      a = x + randomBetween(1.8, -1.8);
      b = z + randomBetween(1.4, -1.4);
    } else {
      a = randomBetween(B.x1, B.x0);
      b = randomBetween(B.z1, B.z0);
    }
    if (a < B.x0 || a > B.x1 || b < B.z0 || b > B.z1 || blocked(a, b)) {
      continue;
    }
    const s = sc(a, b);
    if (s > bs) {
      bs = s;
      best = [a, b];
    }
  }
  return best;
}

export const roamTo = (p, x, z, fast, then, wp) => {
  const s = freeSpot(p, x, z);
  p.exact = false;
  p.go(s[0], s[1], fast, then, wp);
  p.exact = true;
};

const ASIDE = { share: 0.8, most: 3.5 };

/** Out of the way: toward the other side of the room, but never far. */
const stepAside = (x) => x + clamp(-ASIDE.share * x - x, -ASIDE.most, ASIDE.most);

export const BODY_CIRCLES = [
  [0.4, 0.25],
  [-0.03, 0.28],
];

/** Wedged between a friend and the furniture, a pet pushes through for a moment instead of giving up. */
const SQUEEZE = { afterTries: 2, seconds: 1.6, notWithin: 0.8 };
export const isSqueezing = (pet) => pet.activity === 'walk' && pet.squeezeUntil > clock.now;

export const keepDistance = extensible(function (pet, dt) {
  if (isSqueezing(pet)) return;
  let hit = false;
  for (const other of nearbyPets(pet)) {
    if (pet.activity === 'eat') {
      continue;
    }
    const sc = pet.script && pet.script === other.script ? 0.74 : 1;
    const sp1 = pet.root.scale.x;
    const sq1 = other.root.scale.x;
    for (const [a0, ra0] of BODY_CIRCLES) {
      for (const [b0, rb0] of BODY_CIRCLES) {
        const a = a0 * sp1;
        const ra = ra0 * sp1;
        const b = b0 * sq1;
        const rb = rb0 * sq1;
        const dx = pet.pos.x + Math.sin(pet.yaw) * a - other.pos.x - Math.sin(other.yaw) * b;
        const dz = pet.pos.z + Math.cos(pet.yaw) * a - other.pos.z - Math.cos(other.yaw) * b;
        const d = Math.hypot(dx, dz) || 0.01;
        const m = (ra + rb) * sc;
        if (d < m) {
          hit = true;
          const mv = pet.v > 0.12 || (other.v < 0.12 && pets.indexOf(pet) > pets.indexOf(other));
          if (mv) {
            const k = (m - d) * Math.min(1, dt * (pet.v > 0.12 ? 24 : 4), (dt * 3.2) / (m - d));
            const sd = k * 0.7 * (pet.v > 0.12 ? 1 : 0);
            pet.pos.x += (dx / d) * k - (dz / d) * sd;
            pet.pos.z += (dz / d) * k + (dx / d) * sd;
          }
        }
      }
    }
  }
  pet.crowd = hit ? (pet.crowd || 0) + dt : 0;
  if (pet.crowd > 0.5 && isPetFree(pet) && pet.v < 0.2 && pet.activity !== 'sleep') {
    pet.crowd = 0;
    roamTo(pet, pet.pos.x, pet.pos.z, false);
  }
});

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  walkDirectly = Pet.prototype.go;
  Pet.prototype.exact = true;
  Pet.prototype.go = function (x, z, ...r) {
    walkDirectly.call(this, x, z, ...r);
    this.stN = 0;
    this.stT = 0;
    this.path = null;
    if (!this.free && navGrid) {
      this.path = findRoute(this.pos.x, this.pos.z, x, z);
      const e = this.path[this.path.length - 1];
      this.to.set(e[0], 0, e[1]);
      this.t = 9 + Math.hypot(e[0] - this.pos.x, e[1] - this.pos.z) * 2.2;
    }
    if (this.exact) {
      for (const other of nearbyPets(this)) {
        if (
          isPetFree(other) &&
          !(this.script && this.script === other.script) &&
          Math.hypot(other.pos.x - x, other.pos.z - z) < 1
        ) {
          roamTo(other, stepAside(other.pos.x), other.pos.z, false);
        }
      }
    }
  };
  /* blocked by a friend or a chair leg? look for another way, then give up politely */
  Pet.prototype.checkIfStuck = function (dt) {
    this.stT += dt;
    if (this.stT < 0.9) {
      return;
    }
    const m = Math.hypot(this.pos.x - (this.sx || 0), this.pos.z - (this.sz || 0));
    this.sx = this.pos.x;
    this.sz = this.pos.z;
    this.stT = 0;
    if (m > 0.16 || this.free) {
      return;
    }
    this.stN++;
    const isNearlyThere = Math.hypot(this.to.x - this.pos.x, this.to.z - this.pos.z) < SQUEEZE.notWithin;
    if (this.stN >= SQUEEZE.afterTries && !isNearlyThere) this.squeezeUntil = clock.now + SQUEEZE.seconds;
    if (this.stN > 3) {
      this.t = -1;
      return;
    }
    const a = randomBetween(TAU);
    const q = freeCell(this.pos.x + Math.cos(a) * 0.6, this.pos.z + Math.sin(a) * 0.6);
    this.path = [q, ...findRoute(q[0], q[1], this.to.x, this.to.z)];
  };
  /* steer round anyone in the way */
  Pet.prototype.avoid = function (yaw) {
    if (isSqueezing(this)) return 0;
    let add = 0;
    const dt = this.to ? Math.hypot(this.to.x - this.pos.x, this.to.z - this.pos.z) : 9;
    for (const q of nearbyPets(this)) {
      const dx = q.pos.x - this.pos.x;
      const dz = q.pos.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 1.5 || d > dt + 0.35 || (!hasClearLine(this.pos.x, this.pos.z, q.pos.x, q.pos.z) && d > 0.9)) {
        continue;
      }
      const rel = Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw));
      if (Math.abs(rel) < 1.15) {
        add += (rel >= 0 ? -1 : 1) * (1.6 - d) * 1.25;
      }
    }
    return clamp(add, -1.3, 1.3);
  };
}
