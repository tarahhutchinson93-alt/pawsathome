import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { say } from '../../game/session.js';
import { angleTo, approach, checkFavoriteSpot, climbOff, setStatus, slumber } from './furniture-use.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export function* climbCushionTowerOnFurniture(pet, it) {
  if (!pet.model.cat) {
    const a = approach(it);
    walkTo(pet, a[0], a[1], true);
    yield untilStill(pet);
    holdPose(pet, 'reach', angleTo(pet, it.o.position), vec3(it.o.position.x, 1.6, it.o.position.z));
    sound.voice(pet);
    yield seconds(2);
    holdPose(pet, 'sit');
    pet.headTiltTimer = 2;
    pet.headTiltAngle = 0.35;
    yield seconds(2);
    return;
  }
  const q = approach(it, [-0.42, it.F.d / 2 + 0.42]);
  walkTo(pet, q[0], q[1]);
  yield untilStill(pet);
  pet.off0 = q;
  const [a, b] = localPoint(it.o, -0.42, 0.12);
  const [c, d] = localPoint(it.o, 0.45, -0.12);
  holdPose(
    pet,
    'crouch',
    angleTo(pet, {
      x: a,
      z: b,
    }),
    vec3(a, 1, b),
  );
  pet.wiggleTimer = 0.6;
  yield seconds(0.8);
  pet.free = true;
  pet.leap(a, 0.84, b);
  yield () => !pet.leapArc;
  holdPose(pet, 'stand', Math.atan2(c - a, d - b), vec3(c, 1.7, d));
  yield seconds(0.6);
  holdPose(pet, 'crouch');
  yield seconds(0.5);
  pet.leap(c, 1.56, d);
  yield () => !pet.leapArc;
  checkFavoriteSpot(pet, 'tower');
  holdPose(pet, 'sit', it.o.rotation.y - 0.3);
  pet.glanceTimer = 0;
  setStatus(pet, 'surveying the kingdom');
  if (pet === session.selectedPet) {
    say(pet.data.name + ' has claimed the top. Naturally.');
  }
  yield seconds(4);
  if (pet.data.energy < 65 || chance(0.4)) {
    yield* slumber(pet, randomBetween(40, 20), it.o.rotation.y - 0.5);
  } else {
    holdPose(pet, 'groom');
    yield seconds(4);
    holdPose(pet, 'loaf');
    yield randomBetween(12, 6);
  }
  pet.leap(a, 0.84, b);
  yield () => !pet.leapArc;
  yield seconds(0.3);
  yield* climbOff(pet);
}
