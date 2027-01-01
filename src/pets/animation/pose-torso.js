import { clamp, ease, lerp } from '../../core/helpers.js';
import { PI, TAU, chance } from '../../core/units.js';

/** A pet on three legs leans over the ones it has, and bobs along. */
const TRIPOD = { lean: 0.045, stepLean: 0.035, dip: 0.11 };

/** Hips, spine and chest: breathing, bobbing, leaning and wagging. */
export function poseTorso(pet, frame, dt, time) {
  // torso
  const rr0 = Math.abs(pet.rollAngle) > 0.2 ? 1 : 0;
  frame.fearAmount =
    pet.fear > 0.02 && !['lie', 'sleep', 'curl', 'loaf', 'gnaw'].includes(pet.pose)
      ? pet.fear * (1 - frame.upsideDownAmount)
      : 0;
  const hy =
    (frame.pose.hh - frame.landingSquash - frame.fearAmount * 0.13) * frame.model.H +
    frame.breath +
    frame.moveAmount *
      (frame.model.cat
        ? 0.004 * Math.cos(pet.ph * 2)
        : Math.cos(pet.ph * 2) * (0.006 * frame.walkAmount + 0.016 * frame.trotAmount)) +
    frame.runAmount * Math.sin(pet.ph + 0.6) * 0.03 +
    frame.pose.ar * 0.02 +
    frame.moveAmount * (frame.style.bob + frame.babyness * 0.35) * Math.abs(Math.sin(pet.ph)) * 0.035 -
    frame.seniority * 0.045 * frame.model.H * (1 - rr0) +
    frame.moveAmount *
      (1 - frame.runAmount) *
      0.028 *
      frame.model.H *
      (1 - frame.seniority) *
      (1 - rr0) *
      (frame.poseKey === 'stand' ? 1 : 0) +
    (frame.specialNeeds.hop
      ? frame.moveAmount * 0.05 * frame.model.H * Math.abs(Math.sin(pet.ph)) * (1 - frame.runAmount)
      : 0);
  const Lb = frame.model.hz - 0.05 - (frame.model.rz + 0.03);
  frame.pitch =
    -Math.asin(
      clamp(((frame.pose.sh - frame.pose.hh - frame.fearAmount * 0.04) * frame.model.H) / Lb, -0.6, 0.96),
    ) +
    Math.sin(pet.ph) * 0.13 * frame.runAmount +
    // with one front leg, or a sore paw, the whole front end dips on every step
    (frame.specialNeeds.gone === 'fR' || pet.sore
      ? Math.max(0, Math.sin(pet.ph)) * TRIPOD.dip * frame.moveAmount
      : 0) +
    frame.settleAmount * (1 - frame.onSideAmount) * 0.2 -
    (pet.accelerationLean = lerp(
      pet.accelerationLean || 0,
      clamp((pet.v - (pet.v1 ?? pet.v)) / Math.max(dt, 0.001), -6, 6),
      ease(9, dt),
    )) *
      0.022 *
      (1 - frame.runAmount * 0.4) -
    (frame.isBounding
      ? 0.4 * Math.cos(pet.jumpTime * PI) * Math.max(0, Math.sin(pet.jumpTime * PI)) ** 0.35
      : 0) -
    (pet.jumpTime < 1 && !frame.isBounding
      ? 0.24 * Math.sin(pet.jumpTime * TAU) * clamp(0.45 + (pet.jumpHeight || 0), 0, 1)
      : 0);
  frame.bones.body.position.set(
    0,
    hy,
    frame.model.rz + 0.03 + (1 - Math.cos(frame.pitch)) * Lb * 0.45 + frame.pose.bx,
  );
  pet.v1 = pet.v;
  const rest = (1 - frame.moveAmount) * (1 - frame.onSideAmount);
  const wsh = Math.sin(time * 0.33 + frame.model.H * 30) + 0.5 * Math.sin(time * 0.71 + frame.model.L * 50);
  frame.restingHip = pet.restingHip || (pet.restingHip = chance(0.5) ? 1 : -1);
  frame.bones.body.position.x = wsh * 0.009 * rest;
  frame.bones.body.rotation.set(
    frame.pitch,
    0,
    Math.sin(pet.ph) *
      ((frame.model.cat ? 0.045 : 0.028) + frame.babyness * 0.06 + frame.seniority * 0.03) *
      frame.moveAmount *
      (1 - frame.runAmount) +
      (pet.sway || 0) +
      (pet.slipSway || 0) -
      clamp(pet.turnSpeed * pet.v, -2.4, 2.4) * 0.035 +
      wsh * 0.016 * rest +
      frame.restingHip * frame.pose.hr * 0.24 * (1 - frame.onSideAmount) +
      (frame.specialNeeds.wob
        ? (Math.sin(time * 2.1 + frame.model.L * 9) * 0.06 + Math.sin(time * 3.7) * 0.035) *
          (1 - frame.onSideAmount) *
          (0.35 + frame.moveAmount)
        : 0) +
      (frame.specialNeeds.gone
        ? (frame.specialNeeds.gone[1] === 'R' ? -1 : 1) *
          (TRIPOD.lean + TRIPOD.stepLean * frame.moveAmount * Math.sin(pet.ph)) *
          (1 - frame.onSideAmount)
        : 0),
  );
  pet.wiggleTimer = (pet.wiggleTimer || 0) - dt;
  pet.tailPhase = (pet.tailPhase || 0) + dt * (frame.model.cat ? 1.15 : 3.4 + pet.wag * 3.4);
  pet.wiggleAmount = lerp(pet.wiggleAmount || 0, pet.wiggleTimer > 0 ? 1 : 0, ease(10, dt));
  const wig =
    Math.sin(time * 15) * 0.13 * pet.wiggleAmount +
    (frame.model.cat ? 0 : Math.sin(pet.tailPhase) * pet.wag * 0.05) * (1 - pet.wiggleAmount);
  frame.bones.body.rotation.y =
    wig * (1 - frame.moveAmount) * (1 - frame.onSideAmount) + frame.wriggle * 0.15;
  frame.bones.chest.rotation.set(
    frame.runAmount * Math.sin(pet.ph + 1.2) * -0.12 + frame.pose.ar * 0.42,
    (pet.turn || 0) * 0.32 * (1 - frame.pose.cu) -
      wig * (1 - frame.onSideAmount) -
      frame.wriggle * 0.27 +
      frame.pose.cu * 0.5,
    -Math.sin(pet.ph) * (frame.model.cat ? 0.05 : 0.02) * frame.moveAmount * (1 - frame.runAmount) -
      frame.restingHip * frame.pose.hr * 0.24 * (1 - frame.onSideAmount) -
      wsh * 0.012 * rest,
  );
  if (frame.pose.ar > 0.01) {
    frame.bones.body.rotation.x -= frame.pose.ar * 0.3;
  }
  if (pet.shoulderLift) {
    frame.bones.body.rotation.x -= pet.shoulderLift * Math.cos(pet.rollAngle);
  } /* a big head props the shoulders up, the hips stay down */
}
