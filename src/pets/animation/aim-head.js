import { clamp, ease, lerp, smoothstep } from '../../core/helpers.js';
import { PI } from '../../core/units.js';
import { drive, driveOf } from '../personality/breed-drives.js';
import { GOOD_EYE_TURN } from '../care/living-with-it.js';
import { springDamp } from '../pet.js';

const BUMPED_NOSE_LIFT = 0.5;

/** Looks at whatever is interesting, opens the mouth, and keeps the head level. */
export function aimHead(pet, frame, dt, time) {
  // head follows whatever is interesting
  /* aimed from where the head sits at rest, never from the moving head itself, so it can't chase its own tail.
     Things right underneath or behind are not looked at, and small changes are ignored until they add up */
  let ly = 0;
  let lp = 0;
  const gz =
    pet.gz ||
    (pet.gz = {
      y: 0,
      p: 0,
      on: false,
      t: 0,
    });
  if (
    frame.onSideAmount < 0.05 &&
    pet.look &&
    (!frame.specialNeeds.blind || pet.hrT > time) &&
    !frame.isAsleep &&
    !['eat', 'gnaw', 'groom', 'scratch', 'sniff', 'lick'].includes(pet.pose) &&
    pet.wp !== 'sniff'
  ) {
    const fz = frame.model.hc[2] * frame.scale;
    const ex = pet.pos.x + Math.sin(frame.heading) * fz;
    const ez = pet.pos.z + Math.cos(frame.heading) * fz;
    const ey = pet.pos.y + (frame.bones.body.position.y + (frame.model.hc[1] - frame.model.H)) * frame.scale;
    const dx = pet.look.x - ex;
    const dy = pet.look.y - ey;
    const dz = pet.look.z - ez;
    const dh = Math.hypot(dx, dz);
    const bx1 = pet.look.x - pet.pos.x;
    const bz1 = pet.look.z - pet.pos.z;
    const yy = Math.atan2(
      Math.sin(Math.atan2(dx, dz) - frame.heading),
      Math.cos(Math.atan2(dx, dz) - frame.heading),
    );
    const a = Math.abs(yy);
    const far = Math.hypot(bx1, bz1) > 0.3 + frame.model.hc[2] * frame.scale * 0.5 && dh > 0.24;
    gz.on = far && (gz.on ? a < 2.1 : a < 1.55);
    if (gz.on) {
      ly = clamp(yy, -1, 1);
      lp = clamp(-Math.atan2(dy, dh), -0.5, 0.55);
    }
  } else {
    gz.on = false;
  }
  if (Math.abs(ly - gz.y) > 0.09 || (gz.t -= dt) < 0) {
    gz.y = ly;
    gz.t = 0.35;
  }
  if (Math.abs(lp - gz.p) > 0.07 || gz.t >= 0.35) {
    gz.p = lp;
  }
  const lead = clamp(pet.turnSpeed * 0.2, -0.5, 0.5) * (1 - frame.onSideAmount);
  pet.lookYaw = springDamp(
    frame.springs,
    'ly',
    pet.lookYaw,
    clamp(gz.y + (gz.on ? lead * 0.4 : lead), -1.1, 1.1),
    frame.model.cat ? 0.26 : 0.32,
    dt,
    3.6,
  );
  pet.lookPitch = springDamp(frame.springs, 'lp', pet.lookPitch, gz.p, 0.34, dt, 2.6);
  pet.tuck = frame.onSideAmount * (1 - frame.onBackAmount);
  pet.yawnTimer = (pet.yawnTimer || 0) - dt;
  pet.jawT -= dt;
  frame.yawnAmount = pet.yawnTimer > 0 ? Math.sin(clamp(1 - pet.yawnTimer / 1.7, 0, 1) * PI) : 0;
  const jt2 =
    frame.yawnAmount > 0
      ? frame.yawnAmount
      : pet.jawT > 0
        ? 1
        : pet.pose === 'eat' && pet.activity !== 'walk'
          ? 0.35 + 0.35 * Math.sin(time * 11)
          : pet.pose === 'gnaw'
            ? 0.4 + 0.35 * Math.sin(time * 8)
            : !frame.model.cat && !frame.isAsleep && (frame.runAmount > 0.3 || pet.wag > 0.8)
              ? 0.55 + 0.12 * Math.sin(time * 12)
              : 0;
  pet.jaw = lerp(pet.jaw, jt2, ease(18, dt));
  pet.mouthMesh.visible = pet.jaw > 0.06;
  pet.mouthMesh.scale.y = 0.1 + pet.jaw * (frame.model.cat ? 1.05 : 1.15);
  const eatB =
    pet.pose === 'gnaw'
      ? Math.sin(time * 8) * 0.05
      : pet.pose === 'eat' && pet.activity !== 'walk'
        ? Math.sin(time * 11) * 0.07
        : pet.pose === 'groom' || pet.pose === 'lick'
          ? Math.sin(time * 7) * 0.12
          : pet.wp === 'sniff'
            ? Math.sin(time * 9) * 0.05
            : 0;
  const hp =
    ((pet.activity === 'walk' || pet.pose === 'stand') && frame.onSideAmount < 0.05
      ? frame.style.hp +
        driveOf(pet.data).hd +
        (drive(pet.data).nose > 0.6 && pet.activity === 'walk' ? 0.12 : 0) +
        frame.seniority * 0.2 -
        frame.babyness * 0.05 +
        (frame.specialNeeds.blind && pet.activity === 'walk' ? 0.3 + Math.sin(time * 1.7) * 0.1 : 0) +
        (frame.specialNeeds.wob ? Math.sin(time * 7.3) * 0.045 : 0)
      : 0) +
    frame.pose.hp *
      (1 -
        0.72 *
          (pet.nestBlend = lerp(
            pet.nestBlend || 0,
            pet.nest && pet.activity !== 'walk' && !pet.leapArc ? 1 : 0,
            ease(5, dt),
          ))) +
    pet.lookPitch +
    pet.tuck * 0.12 +
    eatB -
    frame.yawnAmount * 0.4 -
    // a bumped nose pulls back
    (pet.bumpTime > 0 ? BUMPED_NOSE_LIFT * Math.min(1, pet.bumpTime * 2) : 0) +
    Math.sin(pet.ph * 2) * (frame.model.cat ? 0.008 : 0.035) * frame.moveAmount;
  const rx = frame.bones.body.rotation.x + frame.bones.chest.rotation.x;
  const hy1 =
    pet.lookYaw +
    (frame.specialNeeds.one ? GOOD_EYE_TURN * (1 - frame.onSideAmount) : 0) +
    (pet.neckGroundYaw || 0) +
    frame.wriggle * 0.75 -
    frame.settleAmount * (1 - frame.onSideAmount) * 0.5;
  frame.bones.neck.rotation.set(
    (-rx * 0.62 + frame.runAmount * 0.16) * (1 - frame.onSideAmount * 0.7) +
      hp * 0.55 +
      frame.settleAmount * (1 - frame.onSideAmount) * 0.35 +
      (pet.neckGroundPitch || 0) * lerp(0.6 + 0.55 * (pet.chinDownAmount || 0), 1, frame.onSideAmount),
    hy1 * 0.45 + frame.pose.ny + frame.pose.cu * 0.55,
    0,
  );
  pet.chinDownAmount = springDamp(
    frame.springs,
    'chn',
    pet.chinDownAmount || 0,
    (frame.isAsleep || pet.isDozing || pet.pose === 'chin') &&
      frame.onSideAmount < 0.05 &&
      frame.pose.sh < 0.6
      ? 1
      : 0,
    0.7,
    dt,
  );
  /* asleep: the neck goes down but the head stays level, chin on the ground */
  frame.bones.head.rotation.set(
    lerp(
      (-rx * 0.38 - frame.runAmount * 0.1) * (1 - frame.onSideAmount * 0.7) +
        hp * 0.45 +
        (pet.neckGroundPitch || 0) * lerp(0.4, -0.55, frame.onSideAmount),
      0.06 + 0.42 * smoothstep(0.3, 0.75, pet.neckGroundPitch || 0) - rx - frame.bones.neck.rotation.x,
      pet.chinDownAmount,
    ),
    hy1 * 0.55 +
      frame.pose.ny * 0.6 +
      frame.pose.cu * 0.45 +
      (pet.smoothHeadShake = springDamp(
        frame.springs,
        'sk',
        pet.smoothHeadShake || 0,
        pet.headShake || 0,
        0.1,
        dt,
      )),
    (pet.tilt || 0) +
      (pet.pose === 'gnaw' ? 0.28 * Math.sin(time * 1.1) : 0) +
      (frame.pose.sc > 0.3 ? -0.38 * frame.pose.sc + Math.sin(time * 24) * 0.03 : 0) +
      Math.sin(time * 0.7 + frame.model.H * 20) * 0.03 +
      (pet.shiverAmount > 0.002 ? Math.sin(time * 44 + 1.1) * pet.shiverAmount * 1.1 : 0),
  );
  for (const [g, k] of pet.neckwearPieces) {
    g.quaternion.identity().slerp(frame.bones.neck.quaternion, k);
    const y = g.userData.y ?? (g.userData.y = g.position.y);
    g.position.y = y - (k > 0.3 ? 0.062 : 0.03) * clamp(frame.bones.neck.rotation.x, 0, 1);
  }
  // ears and tail trail behind
}
