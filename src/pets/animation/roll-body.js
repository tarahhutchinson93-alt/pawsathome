import { clamp, ease, lerp, smoothstep } from '../../core/helpers.js';
import { TAU } from '../../core/units.js';
import { springDamp } from '../pet.js';

/** Tips the whole body over for lying on a side, rolling over and wriggling. */
export function rollBody(pet, frame, dt, time) {
  pet.root.position.copy(pet.pos);
  pet.root.rotation.order = 'YXZ';
  pet.root.rotation.x = pet.slope || 0; // walking up a ramp
  pet.root.rotation.y = pet.yaw + pet.spin; // whole-body roll
  /* tip over slowly, drop onto the side, then rock up onto the back; a full roll carries on over */
  // nobody is left on their back: with nothing asking for a roll, come back upright
  if (!pet.rolling && pet.sideRollAngle == null && pet.rollAngle) {
    pet.sideRollAngle = 0;
  }
  if (pet.rolling) {
    if (!pet.rollTime) {
      pet.rollTime = 0;
    }
    if (pet.pose !== 'lie' || frame.pose.hh < 0.5 || pet.rollTime > 0) {
      pet.rollTime += dt;
      const u = clamp(pet.rollTime / 2.5, 0, 1);
      const f =
        u < 0.36
          ? smoothstep(0, 1, u / 0.36) * 0.5
          : u < 0.62
            ? 0.5 + Math.sin(((u - 0.36) / 0.26) * TAU) * 0.022
            : 0.5 + smoothstep(0, 1, (u - 0.62) / 0.38) * 0.5;
      pet.rollAngle = f * TAU;
      if (u >= 1) {
        pet.rollAngle = 0;
        pet.rolling = false;
        pet.rollTime = 0;
        pet.cv.ra = 0;
      }
    }
  } else if (pet.sideRollAngle != null) {
    if (pet.sideRollAngle && (pet.v > 0.3 || pet.pose !== 'lie')) {
      pet.sideRollAngle = 0;
    }
    const ready = (frame.pose.hh < 0.46 && frame.pose.sh < 0.62) || pet.rollAngle > 0.05;
    if (ready || !pet.sideRollAngle) {
      pet.rollAngle = springDamp(
        frame.springs,
        'ra',
        pet.rollAngle,
        pet.sideRollAngle,
        pet.sideRollAngle ? 0.85 : 0.62,
        dt,
      );
    }
    if (!pet.sideRollAngle && pet.rollAngle < 0.012) {
      pet.rollAngle = 0;
      pet.sideRollAngle = null;
      frame.springs.ra = 0;
    }
  }
  if (pet.previousRollAngle != null) {
    const d = pet.rollAngle - pet.previousRollAngle;
    if (Math.abs(d) < 3) {
      pet.rollAngle = pet.previousRollAngle + clamp(d, -6.5 * dt, 6.5 * dt);
    }
  }
  pet.previousRollAngle = pet.rollAngle;
  frame.rollFromUpright = Math.min(Math.abs(pet.rollAngle), TAU - Math.abs(pet.rollAngle));
  frame.onSideAmount = smoothstep(0.25, 1.25, frame.rollFromUpright);
  frame.onBackAmount = smoothstep(1.75, 2.7, frame.rollFromUpright);
  frame.upsideDownAmount = (1 - Math.cos(pet.rollAngle)) / 2;
  const wrg = (pet.wriggleBlend = springDamp(
    frame.springs,
    'wrg',
    pet.wriggleBlend || 0,
    pet.wriggleUntil > time ? 1 : 0,
    0.35,
    dt,
  ));
  frame.wriggleEnergy = pet.wriggleEnergy = lerp(
    pet.wriggleEnergy || 0,
    Math.max(
      smoothstep(-0.25, 0.5, Math.sin(time * 1.15 + frame.model.L * 30)) *
        clamp(0.2 + pet.delight + Math.max(0, pet.wiggleTimer || 0) * 2, 0, 1),
      wrg * (0.55 + 0.45 * Math.sin(time * 1.9)),
    ) *
      (1 - 0.6 * frame.seniority),
    ease(5, dt),
  );
  frame.wrigglePhase = time * (frame.model.cat ? 3.4 : 5.4);
  frame.wriggle = frame.onBackAmount * Math.sin(frame.wrigglePhase) * (0.18 + 1.15 * frame.wriggleEnergy);
  frame.settleAmount = pet.settleBlend = springDamp(
    frame.springs,
    'sdr',
    pet.settleBlend || 0,
    (pet.sideRollAngle && frame.rollFromUpright < 0.9) || (pet.rolling && pet.rollAngle < 0.9) ? 1 : 0,
    0.4,
    dt,
  );
  const rOff =
    frame.onBackAmount *
    frame.wriggleEnergy *
    Math.sin(frame.wrigglePhase - 0.7) *
    (frame.model.cat ? 0.2 : 0.36);
  pet.flip.rotation.z = pet.rollAngle + rOff;
  pet.flip.position.set(0, frame.jumpLift + (frame.rollFromUpright < 0.001 ? pet.groundLift : 0), 0); // torso
}
