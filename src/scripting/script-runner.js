/**
 * Little scripts: a pet (or two) acting something out yield seconds, or a function to wait for. Any script can be stopped at any moment.
 */
import { clamp, randomBetween, vec3 } from '../core/helpers.js';
import { freeCell } from '../house/pathfinding.js';
import { currentPlaceKey } from '../house/travel.js';
import { Pet } from '../pets/pet.js';
import { clock } from '../state/clock.js';

export const scripts = [];

export function playScript(ps, gen, end) {
  for (const q of ps) {
    q.leaving = null;
  }
  ps.forEach(stopPetScript);
  const s = {
    ps,
    g: gen,
    w: 0,
    end,
    to: 0,
    startedAt: clock.now,
  };
  ps.forEach((pet) => {
    pet.script = s;
    pet.activity = 'do';
    pet.lab = '';
    pet.petted = 0;
    pet.onEat = null;
    pet.busy = 0;
  });
  scripts.push(s);
  return s;
}

export function finishScript(s) {
  const i = scripts.indexOf(s);
  if (i < 0) {
    return;
  }
  scripts.splice(i, 1);
  try {
    s.g.return();
  } catch (e) {
    /* it was finishing itself */
  }
  if (s.end) {
    s.end();
  }
  for (const pet of s.ps) {
    pet.script = null;
    pet.forcedSpeed = 0;
    pet.wiggleTimer = 0;
    pet.sway = 0;
    pet.nest = false;
    if (pet.sideRollAngle) {
      pet.sideRollAngle = 0;
    }
    pet.hid = false;
    // no longer swimming, surfing or running on the spot
    pet.mill = 0;
    pet.slope = 0;
    pet.nudgeTime = 0;
    pet.lab = '';
    // up on something or down in the water: hop back to where they can stand
    const land = Math.abs(pet.pos.y) > 0.02;
    pet.set('idle', {
      t: randomBetween(2.5, 1.2),
      pose: 'stand',
    });
    if (land && pet.root.visible) {
      let q = freeCell(...(pet.off0 || [pet.pos.x, pet.pos.z + 0.5]));
      if (Math.hypot(q[0] - pet.pos.x, q[1] - pet.pos.z) > 1.9) {
        q = freeCell(pet.pos.x, pet.pos.z + 0.9);
      }
      pet.off0 = null;
      pet.leap(q[0], 0, q[1], (q) => {
        q.free = false;
      });
    } else {
      pet.leapArc = null;
      pet.free = false;
      pet.pos.y = 0;
    }
  }
}

export function stopPetScript(pet) {
  if (pet.script) {
    finishScript(pet.script);
  }
}

export const stopAll = () => {
  while (scripts.length) {
    finishScript(scripts[0]);
  }
};

export function runScripts(dt) {
  for (const s of [...scripts]) {
    if (!scripts.includes(s)) {
      continue;
    }
    if (s.ps.some((pet) => pet.loc !== currentPlaceKey() && !pet.isVisitor)) {
      finishScript(s);
      continue;
    }
    s.to += dt;
    if (typeof s.w === 'function') {
      if (!s.w() && s.to < 14) {
        continue;
      }
    } else {
      s.w -= dt;
      if (s.w > 0) {
        continue;
      }
    }
    const r = s.g.next();
    s.to = 0;
    if (r.done) {
      finishScript(s);
    } else {
      s.w = r.value;
    }
  }
}

export const holdPose = (pet, pose, yaw, look) => {
  pet.activity = 'do';
  pet.pose = pose;
  pet.t = 99;
  if (yaw != null) {
    pet.wantYaw = yaw;
  }
  if (look !== undefined) {
    pet.look = look;
  }
};

export const walkTo = (p, x, z, fast, wp) => {
  p.look = null;
  p.go(
    x,
    z,
    fast,
    (other) => {
      other.activity = 'do';
      other.pose = 'stand';
      other.t = 99;
    },
    wp,
  );
};

export const untilStill =
  (...ps) =>
  () =>
    ps.every((pet) => pet.activity !== 'walk' && !pet.leapArc);

export const localPoint = (o, x, z) => [
  o.position.x + x * Math.cos(o.rotation.y) + z * Math.sin(o.rotation.y),
  o.position.z - x * Math.sin(o.rotation.y) + z * Math.cos(o.rotation.y),
];

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Pet.prototype.leap = function (x, y, z, then) {
    const d = Math.hypot(x - this.pos.x, z - this.pos.z);
    this.leapArc = {
      f: this.pos.clone(),
      t: vec3(x, y, z),
      k: 0,
      then,
      T: clamp(0.4 + d * 0.17 + Math.abs(y - this.pos.y) * 0.12, 0.45, 1.5),
    };
    this.jumpTime = 0;
    this.jumpHeight = 0.02;
    if (d > 0.15) {
      this.wantYaw = Math.atan2(x - this.pos.x, z - this.pos.z);
    }
  };
  Pet.prototype.fly = function (dt) {
    const a = this.leapArc;
    if (!a) {
      return;
    }
    a.k = Math.min(1, a.k + dt / a.T);
    this.pos.lerpVectors(a.f, a.t, a.k);
    this.pos.y += Math.sin(a.k * Math.PI) * (0.18 + Math.max(0, a.t.y - a.f.y) * 0.35);
    this.jumpTime = a.k * 0.98;
    if (a.k >= 1) {
      this.leapArc = null;
      this.pos.copy(a.t);
      this.jumpTime = 2;
      if (a.then) {
        a.then(this);
      }
    }
  };
}
