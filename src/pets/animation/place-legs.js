import * as THREE from 'three';
import { vec3 } from '../../core/helpers.js';
import { bendLeg, findFootHome, shapeLeg, stepFoot } from './legs.js';

/** Plants each foot on the ground and bends the leg to reach it. */
export function placeLegs(pet, frame, dt, time) {
  /* a big head props the shoulders up, the hips stay down */
  pet.flip.updateWorldMatrix(true, false);
  frame.bones.body.updateMatrixWorld(true);
  frame.inverseMatrix = new THREE.Matrix4();
  frame.footTarget = vec3(0, 0, 0);
  frame.heading = pet.yaw + pet.spin;
  frame.headingCos = Math.cos(frame.heading);
  frame.headingSin = Math.sin(frame.heading);
  frame.feet = pet.F;
  frame.feetFollowBody = pet.leapArc || frame.jumpLift > 0 || pet.ride || pet.rollAngle > 0.02;
  frame.isMoving = frame.groundSpeed > 0.14 || frame.strideSpeed > 0.06;
  frame.toWorld = (x, z) => [
    pet.pos.x + (x * frame.headingCos + z * frame.headingSin) * frame.scale,
    pet.pos.z + (z * frame.headingCos - x * frame.headingSin) * frame.scale,
  ];
  frame.stepping = 0;
  for (const q in frame.feet) {
    if (frame.feet[q].sw) {
      frame.stepping++;
    }
  }
  for (const [q, f, s] of [
    ['fL', 1, 1],
    ['fR', 1, -1],
    ['rL', 0, 1],
    ['rR', 0, -1],
  ]) {
    const leg = {
      key: q,
      isFront: f,
      side: s,
    };
    findFootHome(pet, frame, leg, dt, time);
    stepFoot(pet, frame, leg, dt, time);
    shapeLeg(pet, frame, leg, dt, time);
    bendLeg(pet, frame, leg, dt, time);
  }
  // head follows whatever is interesting
  /* aimed from where the head sits at rest, never from the moving head itself, so it can't chase its own tail.
     Things right underneath or behind are not looked at, and small changes are ignored until they add up */
}
