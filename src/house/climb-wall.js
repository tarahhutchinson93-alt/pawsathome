import { randomBetween } from '../core/helpers.js';
import { seconds } from '../core/units.js';
import { camera3d } from '../engine/renderer.js';
import { changeNeed, say } from '../game/session.js';
import { isStillUsing, pokeItem, standInFrontOf } from './smart-furniture.js';
import { climbOff, setStatus } from '../pets/behavior/furniture-use.js';
import { careOf } from '../pets/care/special-needs.js';
import { seniorAmount } from '../pets/growth/life-stages.js';
import { holdPose, localPoint } from '../scripting/script-runner.js';

export function* climbWall(pet, it) {
  const r = it.o.rotation.y + Math.PI / 2;
  const c = careOf(pet.data);
  yield standInFrontOf(pet, it, -1.05, 0);
  pet.off0 = localPoint(it.o, -1.05, 0);
  pet.free = true;
  setStatus(pet, 'climbing the steps');
  for (const [x, h] of [
    [-0.42, 0.2],
    [0, 0.4],
    [0.43, 0.6],
  ]) {
    holdPose(pet, 'crouch', r, null);
    yield seniorAmount(pet.data) > 0.3 || c.gone || c.wob ? 0.8 : 0.35;
    const q = localPoint(it.o, x, 0);
    pet.leap(q[0], h, q[1]);
    yield () => !pet.leapArc;
    pokeItem(it, 0.2);
  }
  holdPose(pet, 'sit', it.o.rotation.y, camera3d.position);
  setStatus(pet, 'on top of the world');
  pet.delight = 0.7;
  changeNeed(pet, 'joy', 6);
  if (isStillUsing(pet)) {
    say(
      seniorAmount(pet.data) > 0.3 || c.gone || c.wob
        ? 'One step at a time, and ' + pet.data.name + ' made it. No jumping needed.'
        : pet.data.name + ' is taller than everybody now.',
    );
  }
  yield randomBetween(5, 3);
  for (const [x, h] of [
    [0, 0.4],
    [-0.42, 0.2],
  ]) {
    const q = localPoint(it.o, x, 0);
    pet.leap(q[0], h, q[1]);
    yield () => !pet.leapArc;
    yield seconds(0.25);
  }
  yield* climbOff(pet);
}
