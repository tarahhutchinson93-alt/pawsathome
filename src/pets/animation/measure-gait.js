import { clamp, ease, lerp } from '../../core/helpers.js';
import { PI, TAU } from '../../core/units.js';
import { springDamp } from '../pet.js';

/** Works out jump height, true ground speed and which gait (walk, trot or bound) the legs should use. */
export function measureGait(pet, frame, dt, time) {
  pet.jumpTime += dt * (pet.jumpRate || 2.1);
  frame.jumpLift =
    pet.jumpTime < 1
      ? ((pet.bd ? 4 * pet.jumpTime * (1 - pet.jumpTime) : Math.sin(pet.jumpTime * Math.PI)) *
          pet.jumpHeight) /
        (pet.bd ? frame.scale : 1)
      : 0;
  frame.isBounding = pet.bd && pet.jumpTime < 1 ? 1 : 0;
  // gait: a four-beat walk, a two-beat trot, then a bounding run, each with its own footfall
  {
    const L = pet.lp || (pet.lp = [pet.pos.x, pet.pos.z, 0, 0]);
    const k = ease(16, dt);
    const q = 1 / Math.max(dt, 0.001);
    let a = (pet.pos.x - L[0]) * q;
    let b = (pet.pos.z - L[1]) * q;
    const m = Math.hypot(a, b);
    if (m > 4.5 || pet.leapArc) {
      a = Math.sin(pet.yaw) * pet.v;
      b = Math.cos(pet.yaw) * pet.v;
    }
    L[2] = lerp(L[2], a, k);
    L[3] = lerp(L[3], b, k);
    L[0] = pet.pos.x;
    L[1] = pet.pos.z;
  }
  // on a ride it is the seat that moves, not the pet, so the legs stay still
  const isCarried = !!pet.ride;
  frame.velocityX = pet.mill || isCarried ? 0 : pet.lp[2];
  frame.velocityZ = pet.mill || isCarried ? 0 : pet.lp[3];
  const vm = pet.mill ? pet.v : Math.hypot(frame.velocityX, frame.velocityZ);
  const turning = isCarried ? 0 : pet.turnSpeed * frame.model.L * 0.52 * frame.scale;
  frame.groundSpeed = Math.hypot(vm, turning) / frame.scale;
  frame.strideSpeed = isCarried ? 0 : pet.v / frame.scale;
  frame.moveAmount = clamp(frame.strideSpeed * 1.6, 0, 1);
  const gt = (pet.gaitIndex =
    pet.gaitIndex === 2
      ? frame.strideSpeed < 1.45
        ? 1
        : 2
      : pet.gaitIndex === 1
        ? frame.strideSpeed > 1.85
          ? 2
          : frame.strideSpeed < (frame.model.cat ? 0.95 : 0.88)
            ? 0
            : 1
        : frame.strideSpeed > (frame.model.cat ? 1.2 : 1.12)
          ? 1
          : 0);
  frame.runAmount = pet.runBlend = springDamp(
    frame.springs,
    'gR',
    pet.runBlend || 0,
    gt === 2 ? 1 : 0,
    0.38,
    dt,
  );
  frame.walkAmount =
    (pet.walkBlend = springDamp(frame.springs, 'gW', pet.walkBlend ?? 1, gt === 0 ? 1 : 0, 0.38, dt)) *
    (1 - frame.runAmount);
  frame.trotAmount = 1 - frame.runAmount - frame.walkAmount;
  frame.dutyFactor = 0.64 * frame.walkAmount + 0.5 * frame.trotAmount + 0.38 * frame.runAmount;
  frame.strideLength =
    (0.16 + 0.11 * Math.min(frame.strideSpeed, 1.75)) * (frame.model.H / 0.4) * (1 - 0.16 * frame.seniority);
  /* one clear gait at a time: walk, trot or bound, with a quick change between */
  frame.stepFrequency = Math.min((frame.groundSpeed * frame.dutyFactor) / frame.strideLength, 3.4);
  if (frame.groundSpeed > 0.03) {
    pet.gaitPhase += frame.stepFrequency * dt;
  }
  const OF = {
    fL: 0.25 * frame.walkAmount + 0.5 * frame.trotAmount + 0.46 * frame.runAmount,
    fR: 0.75 * frame.walkAmount + frame.trotAmount + 0.58 * frame.runAmount,
    rL: 0,
    rR: 0.5 * frame.walkAmount + 0.5 * frame.trotAmount + (frame.model.cat ? 0.04 : 0.12) * frame.runAmount,
  };
  for (const q in OF) {
    pet.off[q] = lerp(pet.off[q], OF[q], ease(6, dt));
  }
  pet.ph = pet.gaitPhase * TAU;
  frame.isAsleep = pet.pose === 'sleep' || pet.pose === 'curl';
  frame.breath =
    Math.sin(time * (frame.isAsleep ? 1.5 : 2.3) + frame.model.H * 9) * (frame.isAsleep ? 0.007 : 0.004);
  frame.landingSquash =
    pet.jumpTime >= 1 && pet.jumpTime < 1.4 && pet.jumpHeight > 0.05
      ? Math.sin(((pet.jumpTime - 1) / 0.4) * PI) * 0.13
      : 0;
}
