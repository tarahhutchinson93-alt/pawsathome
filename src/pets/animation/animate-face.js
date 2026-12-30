import { clamp, ease, lerp, randomBetween } from '../../core/helpers.js';
import { babyAmount, seniorAmount, seniorLevel } from '../growth/life-stages.js';
import { driveOf } from '../personality/breed-drives.js';

/** Eyes, tongue, smile and wag strength. */
export function animateFace(pet, frame, dt, time) {
  const pk = clamp(1 - frame.upsideDownAmount * 2.2, 0.001, 1);
  if (pk < 1 || pet.packed) {
    pet.packed = pk < 1;
    for (const o of pet.worn) {
      if (o.userData.slot === 'hat' || o.userData.slot === 'back') {
        o.scale.setScalar(pk);
      }
    }
  }
  pet.blob.material.opacity = 0.42 * (1 - clamp(frame.jumpLift * 1.3, 0, 0.7)); // eyes
  pet.slowBlinkTimer = (pet.slowBlinkTimer || 0) - dt;
  pet.blink -= dt;
  if (pet.blink < -0.14) {
    pet.blink = randomBetween(4.5, 1.4);
  }
  const sl = (frame.isAsleep || pet.isDozing) && pet.activity !== 'walk';
  const cl =
    sl || pet.slowBlinkTimer > 0.4
      ? 1
      : (pet.isSmiling = pet.delight > (pet.isSmiling ? 0.25 : 0.6)) || frame.yawnAmount > 0.4
        ? 1
        : pet.blink < 0
          ? 1
          : 0;
  pet.lid = lerp(pet.lid, cl, ease(sl ? 3 : pet.slowBlinkTimer > 0 ? 4 : 22, dt));
  pet.lids.forEach(
    (l) =>
      (l.rotation.x = lerp(
        -1.18 + 0.17 * seniorLevel(pet.data) * 0.8 + frame.style.lid + (pet.drowsyLid || 0),
        0.98,
        pet.lid,
      )),
  );
  if (frame.specialNeeds.one) {
    pet.lids[1].rotation.x = 0.98;
  }
  pet.arcs.forEach((a, i) => {
    a.visible = pet.lid > 0.75 || (!!frame.specialNeeds.one && i === 1);
    const dn =
      !pet.isSmiling ||
      sl ||
      pet.slowBlinkTimer > 0 ||
      (!!frame.specialNeeds.one && i === 1 && pet.lid <= 0.75);
    a.rotation.z = dn ? Math.PI : 0;
    a.position.y = dn ? pet.model.er * 0.02 : -pet.model.er * 0.42;
  });
  pet.delight = Math.max(0, pet.delight - dt * 0.6);
  pet.tongueMesh.visible =
    (!frame.model.cat &&
      !sl &&
      (pet.delight > 0.1 || frame.runAmount > 0.2 || pet.wag > 0.75) &&
      pet.pose !== 'eat') ||
    ((pet.pose === 'groom' || pet.pose === 'lick') && pet.activity !== 'walk');
  if (pet.tongueMesh.visible) {
    pet.tongueMesh.scale.y = 1.2 + Math.sin(time * 12) * 0.1;
  }
  pet.wag = lerp(
    pet.wag,
    sl
      ? 0
      : clamp(
          (0.08 +
            pet.delight * 0.75 +
            (pet.data.joy - 40) / 260 +
            (pet.v > 1 ? 0.2 : 0) +
            frame.style.wag +
            driveOf(pet.data).wg +
            babyAmount(pet.data) * 0.12) *
            (1 - 0.45 * seniorAmount(pet.data)),
          0.04,
          0.95,
        ),
    ease(3, dt),
  );
}
