import { clamp, lerp, smoothstep } from '../../core/helpers.js';
import { PI } from '../../core/units.js';

/** Where this foot would like to stand, given the pose and any special needs. */
export function findFootHome(pet, frame, leg, dt, time) {
  leg.upperBone = frame.bones[leg.key + 'u'];
  leg.lowerBone = frame.bones[leg.key + 'l'];
  leg.pawBone = frame.bones[leg.key + 'p'];
  leg.parentBone = leg.upperBone.parent;
  leg.foot = frame.feet[leg.key];
  frame.footTarget.copy(leg.upperBone.position);
  leg.parentBone.localToWorld(frame.footTarget);
  pet.flip.worldToLocal(frame.footTarget);
  leg.socketY = frame.footTarget.y;
  leg.socketZ = frame.footTarget.z;
  const bx0 = frame.model.B[leg.key + 'u'][0];
  leg.shape = frame.model.leg[leg.isFront ? 0 : 1];
  leg.homeX = bx0 * (leg.isFront ? 1 : 1 + (1 - Math.min(1, frame.pose.hh)) * 0.42);
  leg.homeZ = leg.socketZ + (leg.isFront ? frame.pose.ff : frame.pose.rf + leg.shape.fz);
  if (frame.model.cat) {
    leg.homeX *= 1 - 0.42 * frame.moveAmount * (1 - frame.runAmount);
  } else {
    leg.homeX *= 1 - 0.18 * frame.moveAmount;
  }
  if (frame.specialNeeds.gone && leg.key[0] === frame.specialNeeds.gone[0]) {
    leg.homeX *= 0.42;
  }
  if (frame.specialNeeds.wob) {
    leg.homeX *= 1.35;
    leg.homeZ += Math.sin(time * 2.7 + (leg.isFront ? 0 : 2) + leg.side) * 0.022 * frame.moveAmount;
  }
  leg.isInCart = frame.specialNeeds.wheels && !leg.isFront && pet.cartAmount > 0.5;
  if (leg.isInCart) {
    leg.foot.new = 1;
  }
  if (!leg.isFront && frame.pose.hr > 0.01) {
    leg.homeX += frame.restingHip * 0.055 * frame.pose.hr * (frame.model.H / 0.4) * (1 - frame.onSideAmount);
    if (leg.side === -frame.restingHip) {
      leg.homeZ += 0.03 * frame.pose.hr;
    }
  }
  leg.liftAmount = leg.isFront
    ? Math.max(frame.pose.fa, leg.side > 0 ? frame.pose.paw : 0)
    : leg.side > 0
      ? frame.pose.sc
      : 0;
}
/** Keeps a planted foot planted, or swings it to its next footfall. */
export function stepFoot(pet, frame, leg, dt, time) {
  leg.footY = 0;
  leg.toeAngle = 0;
  if (frame.feetFollowBody || leg.liftAmount > 0.25 || leg.foot.new) {
    const [wx, wz] = frame.toWorld(leg.homeX, leg.homeZ);
    const k = leg.foot.new ? 0 : Math.exp(-13 * dt);
    leg.foot.x = wx + (leg.foot.ox || 0) * k;
    leg.foot.z = wz + (leg.foot.oz || 0) * k;
    leg.foot.sw = false;
    leg.foot.new = 0;
  } else {
    const [wx, wz] = frame.toWorld(leg.homeX, leg.homeZ);
    const er = Math.hypot(leg.foot.x - wx, leg.foot.z - wz);
    if (er > 0.62 * frame.scale + 0.25) {
      const k = Math.exp(-13 * dt);
      leg.foot.x = wx + (leg.foot.ox || 0) * k;
      leg.foot.z = wz + (leg.foot.oz || 0) * k;
      leg.foot.sw = false;
    } else if (frame.isMoving) {
      const p1 = (((pet.gaitPhase + pet.off[leg.key]) % 1) + 1) % 1;
      if (p1 < frame.dutyFactor) {
        leg.foot.sw = false;
        if (pet.mill) {
          leg.foot.x -= Math.sin(pet.yaw) * pet.v * dt;
          leg.foot.z -= Math.cos(pet.yaw) * pet.v * dt;
        }
        const mxr = frame.strideLength * frame.scale * 0.85 + 0.05;
        if (er > mxr) {
          leg.foot.x = lerp(leg.foot.x, wx, 1 - mxr / er);
          leg.foot.z = lerp(leg.foot.z, wz, 1 - mxr / er);
        }
      } else {
        const k = (p1 - frame.dutyFactor) / (1 - frame.dutyFactor);
        if (!leg.foot.sw) {
          leg.foot.sw = true;
          leg.foot.fx = leg.foot.x;
          leg.foot.fz = leg.foot.z;
        }
        leg.foot.k = k;
        const T = Math.min(
          0.5,
          ((1 - k) * (1 - frame.dutyFactor) + 0.5 * frame.dutyFactor) / Math.max(frame.stepFrequency, 0.4),
        );
        const th = frame.heading + clamp(pet.turnSpeed * T, -0.8, 0.8);
        const c1 = Math.cos(th);
        const s1 = Math.sin(th);
        let ax;
        let az;
        if (pet.mill) {
          [ax, az] = frame.toWorld(leg.homeX, leg.homeZ + frame.strideLength * 0.52);
        } else {
          ax = pet.pos.x + frame.velocityX * T + (leg.homeX * c1 + leg.homeZ * s1) * frame.scale;
          az = pet.pos.z + frame.velocityZ * T + (leg.homeZ * c1 - leg.homeX * s1) * frame.scale;
        }
        const e = smoothstep(0, 1, k);
        leg.foot.x = lerp(leg.foot.fx, ax, e);
        leg.foot.z = lerp(leg.foot.fz, az, e);
        {
          /* up quickly, reach, then set down softly; the wrist folds on the way up and opens before it lands */ const u =
            k ** 0.78;
          leg.footY =
            Math.sin(u * Math.PI) ** 1.15 *
            (leg.isFront
              ? 0.064 + 0.024 * frame.trotAmount + 0.03 * frame.runAmount
              : 0.048 + 0.02 * frame.trotAmount + 0.04 * frame.runAmount) *
            (frame.model.H / 0.4) *
            lerp(0.55, 1, clamp(frame.strideSpeed * 2.2, 0, 1));
          leg.toeAngle = leg.isFront
            ? Math.sin(Math.min(1, k * 1.25) * Math.PI) * (0.85 + 0.25 * frame.runAmount) -
              0.16 * Math.sin(clamp((k - 0.7) / 0.3, 0, 1) * Math.PI)
            : Math.sin(k * PI) * 0.6;
        }
      }
    } else {
      if (!leg.foot.sw && er > (frame.stepping ? 0.12 : 0.045) * frame.scale && frame.stepping < 2) {
        leg.foot.sw = true;
        leg.foot.k = 0;
        leg.foot.fx = leg.foot.x;
        leg.foot.fz = leg.foot.z;
        frame.stepping++;
      }
      if (leg.foot.sw) {
        leg.foot.k = Math.min(1, leg.foot.k + dt / (er > 0.2 ? 0.17 : 0.21));
        const e = smoothstep(0, 1, leg.foot.k);
        leg.foot.x = lerp(leg.foot.fx, wx, e);
        leg.foot.z = lerp(leg.foot.fz, wz, e);
        leg.footY = Math.sin(leg.foot.k * PI) * 0.035;
        leg.toeAngle = Math.sin(leg.foot.k * PI) * 0.35;
        if (leg.foot.k >= 1) {
          leg.foot.sw = false;
        }
      }
    }
  }
  {
    const [wx, wz] = frame.toWorld(leg.homeX, leg.homeZ);
    const m = 0.55 * frame.scale;
    leg.foot.ox = clamp(leg.foot.x - wx, -m, m);
    leg.foot.oz = clamp(leg.foot.z - wz, -m, m);
  }
}
/** Adjusts the target for rolling, waving, digging, scratching and jumping. */
export function shapeLeg(pet, frame, leg, dt, time) {
  const dx = (leg.foot.x - pet.pos.x) / frame.scale;
  const dz = (leg.foot.z - pet.pos.z) / frame.scale;
  leg.footX = dx * frame.headingCos - dz * frame.headingSin;
  leg.footZ = dx * frame.headingSin + dz * frame.headingCos;
  leg.footY += 0.05 - (frame.feetFollowBody ? 0 : pet.flip.position.y);
  if (leg.isInCart) {
    leg.footY += 0.085 * (frame.model.H / 0.4);
    leg.toeAngle = 0.75;
  }
  if (pet.rollAngle > 0.02) {
    const q0 = smoothstep(0.02, 0.3, frame.rollFromUpright);
    leg.footY = lerp(leg.footY, 0.05, q0);
    leg.footX = lerp(leg.footX, leg.homeX, q0);
    leg.footZ = lerp(leg.footZ, leg.homeZ, q0);
    /* on the side the legs rest loosely; on the back the paws fold in and paddle a little */
    const pd =
      Math.sin(time * 2.3 + (leg.isFront ? 0 : 1.4) + (leg.side > 0 ? 0 : 2.2)) * 0.5 +
      Math.sin(time * 3.7 + leg.side) * 0.3;
    const H = frame.model.H;
    leg.footY = lerp(
      leg.footY,
      leg.socketY -
        H * (leg.isFront ? lerp(0.66, 0.4, frame.onBackAmount) : lerp(0.62, 0.36, frame.onBackAmount)) +
        pd * 0.022 * frame.onBackAmount * (1 + pet.delight),
      frame.onSideAmount,
    );
    leg.footZ = lerp(
      leg.footZ,
      leg.socketZ +
        H * (leg.isFront ? lerp(0.3, 0.2, frame.onBackAmount) : lerp(-0.06, 0.02, frame.onBackAmount)) +
        pd * 0.02 * frame.onBackAmount,
      frame.onSideAmount,
    );
    leg.footX = lerp(
      leg.footX,
      leg.homeX * (1 + frame.onBackAmount * (leg.isFront ? 0.15 : 0.75)),
      frame.onSideAmount,
    );
    if (frame.onBackAmount > 0.05) {
      const kk =
        frame.wriggleEnergy *
        Math.sin(
          frame.wrigglePhase * (leg.isFront ? 1 : 1.3) + (leg.side > 0 ? 0 : PI) + (leg.isFront ? 0 : 0.8),
        );
      leg.footY -= kk * H * (leg.isFront ? 0.1 : 0.2) * frame.onBackAmount;
      leg.footZ += kk * H * (leg.isFront ? 0.1 : 0.16) * frame.onBackAmount;
    } else if (pet.isDozing && pet.pawTwitchTimer > 0) {
      leg.footY += Math.sin(time * 19 + (leg.side > 0 ? 0 : 1.7) + (leg.isFront ? 0 : 0.9)) * 0.018;
    }
    leg.toeAngle =
      (leg.isFront ? 1.05 : 0.35) * frame.onBackAmount * frame.onSideAmount +
      (leg.isFront ? 0.3 : 0.12) * frame.onSideAmount * (1 - frame.onBackAmount);
  }
  if (leg.isFront && leg.liftAmount > 0.01) {
    leg.footY = lerp(
      leg.footY,
      leg.socketY -
        frame.model.H * (frame.pose.fa > 0.5 ? 0.5 : 0.32) +
        Math.sin(time * (pet.activity === 'trick' ? 7 : 9) + leg.side) *
          0.025 *
          leg.liftAmount *
          (1 - frame.pose.cw),
      leg.liftAmount,
    );
    leg.footZ = lerp(leg.footZ, leg.socketZ + frame.model.H * 0.5, leg.liftAmount);
  }
  if (leg.isFront && frame.pose.cw > 0.01) {
    leg.footY += frame.model.H * (0.42 + 0.3 * Math.sin(time * 7 + (leg.side > 0 ? 0 : PI))) * frame.pose.cw;
    leg.footZ += frame.model.H * 0.12 * frame.pose.cw;
  }
  if (leg.isFront && frame.pose.li > 0.01 && leg.side > 0) {
    leg.footY += frame.model.H * (0.56 + 0.07 * Math.sin(time * 7)) * frame.pose.li;
    leg.footZ += frame.model.H * 0.22 * frame.pose.li;
  }
  if (leg.isFront && frame.pose.kn > 0.01) {
    const w = Math.max(
      0,
      Math.sin(time * (pet.pose === 'dig' ? (frame.model.cat ? 9 : 15) : 3.4) + (leg.side > 0 ? 0 : PI)),
    );
    leg.footY += w * 0.06 * frame.pose.kn;
    leg.footZ += (pet.pose === 'dig' ? 0.05 - w * 0.1 : 0.04) * frame.pose.kn;
  }
  if (!leg.isFront && leg.side > 0 && frame.pose.sc > 0.01) {
    leg.footY = lerp(
      leg.footY,
      leg.socketY + frame.model.H * 0.3 + Math.sin(time * 24) * 0.035,
      frame.pose.sc,
    );
    leg.footZ = lerp(leg.footZ, leg.socketZ + frame.model.H * 0.62, frame.pose.sc);
  }
  if (frame.isBounding) {
    const k = pet.jumpTime;
    const H = frame.model.H;
    const e = Math.sin(k * PI);
    if (leg.isFront) {
      leg.footZ +=
        H *
        (lerp(0.1, 0.5, smoothstep(0, 0.3, k)) -
          0.12 * smoothstep(0.4, 0.75, k) +
          0.16 * smoothstep(0.75, 1, k));
      leg.footY +=
        H * (0.34 * Math.sin(Math.min(1, k * 1.35) * PI) * (k < 0.74 ? 1 : 0.5) + 0.06 * e) +
        (leg.side > 0 ? 0.018 : 0);
      leg.toeAngle += 0.9 * Math.sin(Math.min(1, k * 1.3) * PI);
    } else {
      leg.footZ += H * lerp(-0.62, 0.3, smoothstep(0.18, 0.95, k));
      leg.footY += H * 0.38 * smoothstep(0.22, 0.5, k) * (1 - smoothstep(0.72, 1, k));
      leg.toeAngle += 0.7 * (1 - smoothstep(0.3, 0.7, k));
    }
  } else if (frame.jumpLift > 0 || pet.leapArc) {
    const k = clamp(pet.jumpTime, 0, 1);
    const e = Math.sin(k * PI);
    leg.footY += 0.075 * e;
    leg.footZ += (leg.isFront ? 0.16 : -0.18) * Math.cos(k * PI) * e;
  }
}
/** Two-bone inverse kinematics with a top speed per joint, so nothing snaps. */
export function bendLeg(pet, frame, leg, dt, time) {
  let ph = 0;
  if (!leg.isFront) {
    ph = Math.min(
      1.45,
      lerp(leg.shape.p0, 1.38, frame.pose.mt * (1 - frame.pose.sc * (leg.side > 0 ? 1 : 0))) +
        leg.toeAngle * 1.1,
    );
    leg.footY += leg.shape.m * Math.cos(ph);
    leg.footZ -= leg.shape.m * Math.sin(ph);
  }
  frame.footTarget.set(leg.footX, leg.footY, leg.footZ);
  pet.flip.localToWorld(frame.footTarget);
  frame.inverseMatrix.copy(leg.parentBone.matrixWorld).invert();
  frame.footTarget.applyMatrix4(frame.inverseMatrix).sub(leg.upperBone.position);
  const l1 = leg.shape.a;
  const l2 = leg.shape.b;
  const dw = Math.max(0.05, Math.hypot(frame.footTarget.x, frame.footTarget.y));
  const fx = clamp(Math.atan2(frame.footTarget.x, Math.max(0.06, -frame.footTarget.y)), -0.62, 0.62);
  const dy = frame.footTarget.y > 0 ? frame.footTarget.y : -dw;
  const mxr = (l1 + l2) * 0.985;
  const raw = Math.hypot(dy, frame.footTarget.z);
  const d =
    raw > mxr * 0.94
      ? mxr * 0.94 + mxr * 0.06 * (1 - Math.exp(-(raw - mxr * 0.94) / (mxr * 0.06)))
      : Math.max(raw, Math.abs(l1 - l2) + 0.03);
  const th = Math.atan2(-frame.footTarget.z, -dy);
  const al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const ga = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  const k = leg.isFront ? 1 : -1;
  // joints have a top speed, so nothing ever snaps
  const J = leg.foot.j || (leg.foot.j = [0, 0, 0]);
  const lim = 21 * dt + 0.004;
  const go = (i, v) => {
    const e = Math.atan2(Math.sin(v - J[i]), Math.cos(v - J[i]));
    return (J[i] += Math.abs(e) > lim ? Math.sign(e) * lim : e);
  };
  if (leg.foot.j0 !== 1) {
    J[0] = th + k * al;
    J[1] = -k * ga;
    J[2] = fx;
    leg.foot.j0 = 1;
  }
  let ua0 = th + k * al;
  let lr0 = -k * ga;
  /* elbows and knees stay above the floor when the body is low */
  if (frame.rollFromUpright < 0.3 && leg.liftAmount < 0.5 && leg.socketY < l1 + 0.05) {
    const am = Math.acos(clamp((leg.socketY - 0.055 * (frame.model.H / 0.4)) / l1, -1, 1));
    const w = 1 - smoothstep(0.05, 0.3, frame.rollFromUpright);
    const u1 = Math.abs(ua0) < am ? (ua0 < 0 ? -am : am) : ua0;
    if (u1 !== ua0) {
      const ey = -l1 * Math.cos(u1);
      const ez = -l1 * Math.sin(u1);
      const ph1 = Math.atan2(-(frame.footTarget.z - ez), -(dy - ey));
      ua0 = lerp(ua0, u1, w);
      lr0 = lerp(lr0, Math.atan2(Math.sin(ph1 - u1), Math.cos(ph1 - u1)), w);
    }
  }
  const ua = go(0, ua0);
  const lr = go(1, lr0);
  leg.upperBone.rotation.set(ua - leg.shape.u0, 0, go(2, fx));
  leg.lowerBone.rotation.x = lr - (leg.shape.l0 - leg.shape.u0);
  const sm =
    frame.bones.body.rotation.x +
    (leg.isFront ? frame.bones.chest.rotation.x : 0) +
    leg.upperBone.rotation.x +
    leg.lowerBone.rotation.x;
  if (leg.isFront) {
    leg.pawBone.rotation.x = lerp(lerp(-sm, 0.5, leg.liftAmount), 0.25, frame.onSideAmount) + leg.toeAngle;
  } else {
    leg.pawBone.rotation.x = leg.shape.p0 - ph - sm;
    frame.bones[leg.key + 't'].rotation.x =
      ph - leg.shape.p0 + leg.toeAngle * 0.5 + (leg.side > 0 ? frame.pose.sc * 0.6 : 0);
  }
}
