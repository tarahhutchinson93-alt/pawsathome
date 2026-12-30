import { clamp, ease, lerp, randomBetween } from '../../core/helpers.js';
import { PI } from '../../core/units.js';
import { IS_NIGHT } from '../../engine/renderer.js';
import { springDamp } from '../pet.js';

/** Ears and tail trail behind the body and show the mood. */
export function poseEarsAndTail(pet, frame, dt, time) {
  // ears and tail trail behind
  const bob =
    Math.sin(pet.ph * 2) * frame.moveAmount * 0.5 +
    (frame.jumpLift > 0 ? Math.cos(pet.jumpTime * PI) * 1.2 : 0);
  pet.earVelocity += ((bob - pet.earAngle) * 160 - pet.earVelocity * 9) * dt;
  pet.earAngle += pet.earVelocity * dt;
  const fl = frame.model.b.ear === 'flop';
  for (const [e, s] of [
    ['earL', 1],
    ['earR', -1],
  ]) {
    frame.bones[e].rotation.set(
      (fl ? pet.earAngle * 0.12 : -0.22 * pet.delight) - frame.fearAmount * (fl ? 0.25 : 0.6),
      0,
      fl
        ? s * (0.08 + Math.abs(pet.earAngle) * 0.3)
        : s * (-0.08 + 0.16 * pet.delight) * -1 + (pet.tw > 0 && s > 0 ? Math.sin(pet.tw * 40) * 0.15 : 0),
    );
  }
  pet.pawTwitchTimer = (pet.pawTwitchTimer || 0) - dt;
  if (pet.pawTwitchTimer < -randomBetween(14, 8)) {
    pet.pawTwitchTimer = randomBetween(1.4, 0.6);
  }
  pet.tw = (pet.tw || 0) - dt;
  if (pet.tw < -5) {
    pet.tw = randomBetween(0.3, 0.1);
  }
  const low =
    pet.activity !== 'walk' &&
    [
      'sit',
      'lie',
      'sleep',
      'loaf',
      'shake',
      'groom',
      'scratch',
      'five',
      'curl',
      'gnaw',
      'chin',
      'sploot',
    ].includes(pet.pose) &&
    !pet.sideRollAngle &&
    !pet.rolling;
  pet.tl = pet.tl || 0;
  if (pet.tailGroundPitch && !(pet.rollAngle > 0 || frame.pose.hh < 0.8 || frame.pose.sh < 0.8)) {
    pet.tailGroundPitch = springDamp(frame.springs, 'tg1', pet.tailGroundPitch, 0, 0.4, dt);
  }
  if (pet.tailGroundPitch < 0.003) {
    pet.tailGroundPitch = 0;
  }
  if (frame.model.cat) {
    // a cat's tail talks slowly: up when friendly, wrapped when settled, twitching when hunting
    const wr = (pet.wrap = lerp(pet.wrap || 0, low ? 1 : 0, ease(4, dt)));
    const hunt = (pet.huntBlend = lerp(
      pet.huntBlend || 0,
      pet.pose === 'crouch' || pet.pose === 'bow' ? 1 : 0,
      ease(5, dt),
    ));
    const gl = pet.delight > 0.3 && !low ? Math.sin(time * 26) * 0.035 : 0;
    const sw = Math.sin(pet.tailPhase);
    frame.bones.t0.rotation.set(
      lerp(
        -frame.pitch * 0.5 +
          lerp(frame.moveAmount * 0.25 + pet.delight * 0.3 - frame.fearAmount * 0.9, -0.9, hunt),
        -1.02 - frame.pitch,
        wr,
      ),
      0,
      sw * 0.1 * (1 - wr) + wr * 0.42 + gl,
    );
    frame.bones.t1.rotation.set(0, 0, Math.sin(pet.tailPhase - 0.8) * 0.16 * (1 - wr * 0.7) + wr * 0.85 + gl);
    frame.bones.t2.rotation.set(
      0,
      0,
      Math.sin(pet.tailPhase - 1.6) * 0.26 * (1 - wr * 0.4) +
        wr * 0.75 +
        gl +
        hunt * Math.sin(time * 5.5) * 0.3,
    );
    if (pet.pup.length) {
      for (const p of pet.pup) {
        p.scale.x = lerp(p.scale.x, hunt > 0.5 || pet.v > 1.6 ? 1 : IS_NIGHT ? 0.82 : 0.5, ease(4, dt));
      }
    }
  } else {
    const wa = pet.wag * 0.55;
    for (let i = 0; i < 3; i++) {
      frame.bones['t' + i].rotation.y = Math.sin(pet.tailPhase - i * 0.4) * wa * (i ? 0.6 : 1);
      frame.bones['t' + i].rotation.z = Math.sin(pet.tailPhase - i * 0.4) * wa * 0.6;
      frame.bones['t' + i].rotation.x = i
        ? 0
        : (low ? (frame.model.b.tail === 'plain' ? -0.6 : 0) - frame.pitch : -frame.pitch * 0.5) -
          frame.fearAmount * (frame.model.b.tail === 'curl' ? 0.55 : 1.15) -
          (1 - clamp(pet.wag * 2.2 + frame.moveAmount * 0.7, 0, 1)) *
            (frame.model.b.tail === 'plain' ? 0.42 : 0.08) -
          frame.pose.cu * 0.4;
    }
    if (frame.pose.cu > 0.01) {
      for (let i = 0; i < 3; i++) {
        frame.bones['t' + i].rotation.y += frame.pose.cu * (i ? 0.75 : 0.9);
      }
    }
  }
  if (pet.tailGroundPitch) {
    frame.bones.t0.rotation.x += pet.tailGroundPitch * Math.cos(pet.rollAngle) * 0.75;
    frame.bones.t1.rotation.x += pet.tailGroundPitch * Math.cos(pet.rollAngle) * 0.25;
  } else if (frame.bones.t1.rotation.x && frame.model.cat) {
    frame.bones.t1.rotation.x = 0;
  }
  for (const w of pet.wings) {
    w.rotation.z = -w.userData.flap * (0.6 + Math.sin(time * (frame.jumpLift > 0 ? 24 : 3)) * 0.16);
  }
  // rolling: rest the lowest point of the real body on the floor, and tuck hats and wings away
}
