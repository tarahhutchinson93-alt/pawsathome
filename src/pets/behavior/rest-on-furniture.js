import { pick, randomBetween } from '../../core/helpers.js';
import { chance } from '../../core/units.js';
import { checkFavoriteSpot, climbOff, climbOn, setStatus, slumber } from './furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';

export function* restOnFurniture(pet, it, q, i = 0) {
  const F = it.F;
  const s = F.sp[i % F.sp.length];
  yield* climbOn(pet, it, s[0], s[1], F.h);
  const yaw = it.o.rotation.y + (s[0] > 0 ? -0.35 : 0.35) + (it.k === 'bed' ? randomBetween(0.6, -0.6) : 0);
  checkFavoriteSpot(pet, it.k);
  pet.nest = it.k === 'bed';
  if (pet.data.energy < 62 || chance(0.35 + pet.data.per.lazy * 0.4)) {
    yield* slumber(pet, randomBetween(46, 22), yaw);
  } else {
    holdPose(pet, 'sit', yaw);
    setStatus(pet, 'lounging');
    yield randomBetween(4, 2);
    for (let n = 0; n < 3; n++) {
      holdPose(pet, pick(pet.model.cat ? ['loaf', 'groom', 'loaf', 'sit'] : ['lie', 'lie', 'sit']), yaw);
      if (chance(0.3)) {
        pet.yawn();
      }
      yield randomBetween(6, 3);
    }
  }
  pet.nest = false;
  yield* climbOff(pet);
}
