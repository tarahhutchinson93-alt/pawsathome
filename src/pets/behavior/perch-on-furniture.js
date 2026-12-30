import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { chatter, checkFavoriteSpot, climbOff, climbOn, setStatus, slumber } from './furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';

export function* perchOnFurniture(pet, it, q, i = 0) {
  const s = it.F.sp[i % 2];
  yield* climbOn(pet, it, s[0], s[1], it.F.h);
  checkFavoriteSpot(pet, 'perch');
  const yw = it.o.rotation.y + Math.PI;
  setStatus(pet, 'looking out of the window');
  holdPose(pet, 'sit', yw, vec3(it.o.position.x + randomBetween(1, -1), 2.2, it.o.position.z - 3));
  for (let n = 0; n < 5; n++) {
    yield randomBetween(3.4, 1.8);
    pet.look = vec3(it.o.position.x + randomBetween(1.6, -1.6), randomBetween(2.6, 1.6), it.o.position.z - 3);
    if (pet.model.cat) {
      if (n === 2) {
        chatter(pet);
      }
    } else if (n === 2) {
      pet.open();
      sound.voice(pet);
      pet.wag = 0.8;
    }
  }
  if (pet.data.energy < 60) {
    yield* slumber(pet, randomBetween(30, 16), it.o.rotation.y + 0.4);
  } else {
    holdPose(pet, 'loaf', it.o.rotation.y + 0.5);
    yield randomBetween(8, 4);
  }
  yield* climbOff(pet);
}
