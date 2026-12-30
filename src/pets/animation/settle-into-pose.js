import { lerp, smoothstep } from '../../core/helpers.js';
import { updateCare } from '../care/special-needs.js';
import { LOW_POSES, MOVING_POSES, POSE_KEYS, springDamp } from '../pet.js';

/** Eases every joint value toward the pose the pet is in. Lying down goes hips first, getting up goes chest first. */
export function settleIntoPose(pet, frame, dt, time) {
  /* a moving animal is always on its walking legs, whatever it was asked to do */
  frame.poseKey =
    Math.abs(pet.rollAngle) > 0.05 && !LOW_POSES.includes(pet.pose)
      ? 'lie'
      : pet.activity === 'walk'
        ? pet.wp || 'stand'
        : pet.v > 0.3 && !MOVING_POSES.includes(pet.pose) && !pet.leapArc && !pet.free
          ? 'stand'
          : pet.pose;
  const P = updateCare(pet, frame.specialNeeds, frame.poseKey, dt);
  const slo = LOW_POSES.includes(frame.poseKey) || frame.poseKey === 'stretch';
  frame.springs = pet.cv || (pet.cv = {});
  /* lying down goes hips first, then the elbows slide out. Getting up is chest first, then the hips push */
  if (LOW_POSES.includes(frame.poseKey)) {
    pet.wasLyingDown = 1;
  } else if ((frame.pose.sh > 0.88 && frame.pose.hh > 0.5) || (P.hh < 0.6 && frame.pose.sh > 0.85)) {
    pet.wasLyingDown = 0;
  }
  for (const k of POSE_KEYS) {
    let g = P[k] || 0;
    let T = (slo ? 0.5 : 0.24) * (1 + 0.9 * frame.seniority);
    if (LOW_POSES.includes(frame.poseKey)) {
      const w = smoothstep(P.hh + 0.07, 0.72, frame.pose.hh);
      if (k === 'sh') {
        g = lerp(g, 0.98, w);
      } else if (k === 'ff') {
        g *= 1 - w;
      } else if (k === 'hp') {
        g *= 1 - w * 0.8;
      }
      if (k === 'hh') {
        T = 0.42 * (1 + frame.seniority);
      }
    } else if (pet.wasLyingDown) {
      T = 0.36 * (1 + 1.1 * frame.seniority);
      if (k === 'hh' && P.hh > 0.5) {
        g = lerp(Math.min(frame.pose.hh, 0.42), g, smoothstep(0.6, 0.9, frame.pose.sh));
      }
    }
    if (k === 'hp' || k === 'ny') {
      T = slo ? 0.6 : 0.3;
    }
    frame.pose[k] = springDamp(frame.springs, k, frame.pose[k], g, T, dt);
  }
}
