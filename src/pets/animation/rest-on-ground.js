import { clamp, ease, lerp, smoothstep, vec3 } from '../../core/helpers.js';
import { BONE_NAMES } from '../body/body-builder.js';
import { LOW_POSES, springDamp } from '../pet.js';

/** Keeps the lowest point of the body, tail and head resting on the floor instead of in it. */
export function restOnGround(pet, frame, dt, time) {
  // rolling: rest the lowest point of the real body on the floor, and tuck hats and wings away
  if (!frame.model.lowB) {
    const A = frame.model.g.attributes.skinIndex;
    const Wt = frame.model.g.attributes.skinWeight;
    frame.model.lowB = [];
    frame.model.lowH = [];
    frame.model.lowL = [];
    for (const v of frame.model.low) {
      let b = 0;
      let w = -1;
      for (let k = 0; k < 4; k++) {
        const x = Wt.array[v * 4 + k];
        if (x > w) {
          w = x;
          b = A.array[v * 4 + k];
        }
      }
      const n = BONE_NAMES[b];
      (n === 'head' || n === 'neck'
        ? frame.model.lowH
        : n === 'body' || n === 'chest'
          ? frame.model.lowB
          : n.startsWith('ear')
            ? []
            : n[0] === 't'
              ? frame.model.lowT || (frame.model.lowT = [])
              : frame.model.lowL
      ).push(v);
    }
    frame.model.lowT = frame.model.lowT || [];
  }
  if (
    pet.rollAngle > 0 ||
    frame.pose.hh < 0.8 ||
    frame.pose.sh < 0.8 ||
    pet.groundLift > 0.001 ||
    pet.neckGroundPitch ||
    pet.neckGroundYaw
  ) {
    pet.flip.updateMatrixWorld(true);
    const v = vec3(0, 0, 0);
    const lowest = (L0, sk) => {
      let mn = 9;
      for (let i = 0; i < L0.length; i += sk) {
        pet.base.getVertexPosition(L0[i], v);
        v.applyMatrix4(pet.base.matrixWorld);
        if (v.y < mn) {
          mn = v.y;
        }
      }
      return mn - pet.pos.y;
    };
    let mn = lowest(frame.model.lowB, frame.rollFromUpright > 0 ? 1 : 4);
    if (frame.rollFromUpright < 0.6) {
      mn = Math.min(mn, lerp(lowest(frame.model.lowL, 3), mn, smoothstep(0.2, 0.6, frame.rollFromUpright)));
    }
    const L = (0.006 - mn) / frame.scale;
    let g = 0;
    if (frame.rollFromUpright > 0) {
      const kr = smoothstep(0, 0.45, frame.rollFromUpright);
      g = lerp(pet.groundLift, L, Math.max(kr, L > pet.groundLift ? ease(14, dt) : 0));
      pet.flip.position.y += g;
      pet.groundLift = Math.max(0, L);
    } else {
      pet.groundLift = clamp(pet.groundLift + L * ease(L > 0 ? 16 : 9, dt), 0, 0.3);
    }
    /* so does the tail */
    if (frame.model.lowT.length) {
      const et = lowest(frame.model.lowT, 2) + (frame.rollFromUpright > 0 ? g : 0) * frame.scale - 0.004;
      pet.tailGroundPitch = clamp(
        (pet.tailGroundPitch || 0) - clamp(et / frame.scale, -0.25, 0.12) * dt * (et < 0 ? 14 : 4),
        0,
        1.7,
      );
    }
    /* the head rests on the ground too: bend the neck until it just touches */
    const low1 = frame.rollFromUpright > 0.3 || LOW_POSES.includes(pet.pose);
    const hm = lowest(frame.model.lowH, 2) + (frame.rollFromUpright > 0 ? g : 0) * frame.scale;
    const e = hm - 0.008;
    pet.shoulderLift =
      frame.rollFromUpright > 0.3
        ? clamp(
            (pet.shoulderLift || 0) -
              clamp(e / frame.scale, -0.2, 0.2) *
                dt *
                (e < 0 && (pet.neckGroundPitch > 0.8 || pet.neckGroundPitch < -0.5) ? 6 : e > 0 ? 3 : 0),
            0,
            0.4,
          )
        : springDamp(frame.springs, 'hl', pet.shoulderLift || 0, 0, 0.4, dt);
    if (frame.rollFromUpright > 0.3) {
      const q = clamp(e / (frame.model.hs * frame.scale), -1, 1) * dt * 5;
      pet.neckGroundYaw = clamp((pet.neckGroundYaw || 0) - q * Math.sin(pet.rollAngle), -0.55, 0.55);
      pet.neckGroundPitch = clamp((pet.neckGroundPitch || 0) + q * Math.cos(pet.rollAngle), -0.6, 0.95);
    } else if (
      (pet.pose === 'sleep' || pet.pose === 'curl' || pet.pose === 'chin' || pet.isDozing) &&
      low1 &&
      frame.pose.sh < 0.6
    ) {
      pet.neckGroundPitch = clamp(
        (pet.neckGroundPitch || 0) + clamp(e / (frame.model.hs * frame.scale), -1, 1) * dt * 2.2,
        -0.8,
        0.75,
      );
      pet.neckGroundYaw = springDamp(frame.springs, 'hy1', pet.neckGroundYaw || 0, 0, 0.45, dt);
    } else {
      const u = e < 0 && low1 ? clamp(-e / (frame.model.hs * frame.scale), 0, 1) * dt * 7 : 0;
      pet.neckGroundPitch = u
        ? clamp((pet.neckGroundPitch || 0) - u, -0.8, 0)
        : springDamp(frame.springs, 'hp1', pet.neckGroundPitch || 0, 0, 0.5, dt);
      pet.neckGroundYaw = springDamp(frame.springs, 'hy1', pet.neckGroundYaw || 0, 0, 0.45, dt);
    }
    if (Math.abs(pet.neckGroundPitch) < 0.002) {
      pet.neckGroundPitch = 0;
    }
    if (Math.abs(pet.neckGroundYaw) < 0.002) {
      pet.neckGroundYaw = 0;
    }
  }
}
