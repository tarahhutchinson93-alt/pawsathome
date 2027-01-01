import { clamp, ease, lerp, smoothstep } from '../../core/helpers.js';
import { pets } from '../../game/session.js';
import { hasClearLine, navGrid } from '../../house/pathfinding.js';
import { careOf } from '../care/special-needs.js';
import { babyAmount, seniorAmount } from '../growth/life-stages.js';
import { drive, driveOf } from '../personality/breed-drives.js';
import { MOVEMENT_STYLES, springDamp } from '../pet.js';

/** Follows the path, turns with weight and moves the body across the floor. */
export function steer(pet, frame, dt, time) {
  frame.model = pet.model;
  frame.pose = pet.cur;
  frame.bones = pet.bones;
  pet.t -= dt;
  pet.fly(dt);
  let tv = 0;
  if (pet.activity === 'walk') {
    const pt = pet.path || [
      [pet.to.x, pet.to.z],
    ]; /* drop a turning point once it is reached, passed, or the way beyond it is clear */
    pet.pathCheckTimer = (pet.pathCheckTimer || 0) - dt;
    while (
      pt.length > 1 &&
      (Math.hypot(pt[0][0] - pet.pos.x, pt[0][1] - pet.pos.z) < 0.24 ||
        ((pt[0][0] - pet.pos.x) * (pt[1][0] - pt[0][0]) + (pt[0][1] - pet.pos.z) * (pt[1][1] - pt[0][1]) <
          0 &&
          Math.hypot(pt[0][0] - pet.pos.x, pt[0][1] - pet.pos.z) < 0.9))
    ) {
      pt.shift();
    }
    if (pt.length > 1 && pet.pathCheckTimer < 0 && navGrid) {
      pet.pathCheckTimer = 0.18;
      if (hasClearLine(pet.pos.x, pet.pos.z, pt[1][0], pt[1][1])) {
        pt.shift();
      }
    }
    let dx = pt[0][0] - pet.pos.x;
    let dz = pt[0][1] - pet.pos.z;
    const d = Math.hypot(dx, dz) + (pt.length > 1 ? 1 : 0);
    if (pt.length > 1) {
      const k = smoothstep(0.75, 0.24, d - 1) * 0.6;
      dx = lerp(dx, pt[1][0] - pet.pos.x, k);
      dz = lerp(dz, pt[1][1] - pet.pos.z, k);
    }
    pet.wantYaw = Math.atan2(dx, dz);
    pet.checkIfStuck(dt);
    if (pets.length > 1 && !pet.leapArc) {
      pet.wantYaw += pet.avoidanceYaw = springDamp(
        pet.cv || (pet.cv = {}),
        'av',
        pet.avoidanceYaw || 0,
        pet.avoid(pet.wantYaw),
        0.32,
        dt,
      );
    }
    const aw = Math.abs(Math.atan2(Math.sin(pet.wantYaw - pet.yaw), Math.cos(pet.wantYaw - pet.yaw)));
    if (d < 0.1 || (d < 0.27 && aw > 0.8) || pet.t < 0) {
      if (d >= 0.1 && d < 0.27) {
        pet.nudge(pt[0][0], pt[0][1], 0.3);
      }
      const f = pet.then;
      pet.set('idle');
      if (f) {
        f(pet);
      }
    } else {
      const a = Math.abs(Math.atan2(Math.sin(pet.wantYaw - pet.yaw), Math.cos(pet.wantYaw - pet.yaw)));
      tv =
        (pet.fast ? 2.7 : pet.wp ? 0.6 : frame.model.cat ? 0.72 : 1) *
        clamp(1.22 - a * 1.05, 0.05, 1) *
        Math.min(1, 0.3 + d * 1.2);
      if (pt.length < 2) {
        tv = Math.min(tv, 0.28 + d * 2.3);
      }
    }
  }
  if (pet.forcedSpeed && pet.activity !== 'walk') {
    tv = pet.forcedSpeed;
  }
  frame.seniority = seniorAmount(pet.data);
  frame.babyness = babyAmount(pet.data);
  frame.style = MOVEMENT_STYLES[pet.data.pn] || MOVEMENT_STYLES.gentle;
  frame.specialNeeds = careOf(pet.data);
  frame.scale = pet.root.scale.x;
  const old = frame.seniority ? 0.86 - 0.32 * frame.seniority : 1;
  tv *=
    old *
    lerp(1, frame.scale, 0.5) *
    (pet.fast ? 1 : frame.style.sp) *
    frame.specialNeeds.sp *
    (pet.carePace ?? 1) *
    (pet.ailPace ?? 1) *
    driveOf(pet.data).sp *
    (pet.fast ? 1 + 0.16 * drive(pet.data).run - 0.1 * drive(pet.data).lap : 1);
  if (frame.seniority) {
    tv = Math.min(tv, 1.75 - 0.7 * frame.seniority);
  }
  if (Math.abs(pet.rollAngle) > 0.35) {
    tv = 0;
  }
  pet.v = lerp(pet.v, tv, ease(pet.fast ? 6.5 : 5, dt));
  if (pet.v < 0.004) {
    pet.v = 0;
  }
  // turn like a body with weight: ease in, ease out, never snap
  if (pet.wantYaw != null && Math.abs(pet.rollAngle) < 0.35) {
    const a = Math.atan2(Math.sin(pet.wantYaw - pet.yaw), Math.cos(pet.wantYaw - pet.yaw));
    const mx =
      lerp(pet.activity === 'walk' || pet.fast ? 2.7 : 2.3, pet.fast ? 4.6 : 3.7, clamp(pet.v / 1.4, 0, 1)) *
      old;
    pet.turnSpeed = lerp(pet.turnSpeed, clamp(a * 5.5, -mx, mx), ease(11, dt));
    if (Math.abs(a) < 0.004 && Math.abs(pet.turnSpeed) < 0.02) {
      pet.turnSpeed = 0;
    }
    pet.yaw += pet.turnSpeed * dt;
    pet.turn = lerp(pet.turn || 0, clamp(a, -0.75, 0.75), ease(7, dt));
  } else {
    pet.turnSpeed = 0;
  }
  if (!pet.mill) {
    pet.pos.x += Math.sin(pet.yaw) * pet.v * dt;
    pet.pos.z += Math.cos(pet.yaw) * pet.v * dt;
  }
  if (pet.nudgeTime > 0) {
    const k = Math.min(1, dt / pet.nudgeTime);
    pet.pos.x = lerp(pet.pos.x, pet.nx, k);
    pet.pos.z = lerp(pet.pos.z, pet.nz, k);
    pet.nudgeTime -= dt;
  }
  /* a moving animal is always on its walking legs, whatever it was asked to do */
}
