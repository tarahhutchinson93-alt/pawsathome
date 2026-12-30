/** Small steps shared by the scenes pets act out with furniture. */
import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { angleToPoint, isStillUsing, standInFrontOf } from '../smart-furniture.js';
import { climbOff, setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

/** Tells the player, but only about the pet they are watching. */
export function tell(pet, text) {
  if (isStillUsing(pet)) say(text);
}

/** Calls `draw(progress)` every frame, with progress going from 0 to 1. */
export function* animateOver(duration, draw) {
  for (let time = 0; time < duration; time += clock.frameSeconds) {
    draw(time / duration);
    yield seconds(0);
  }
  draw(1);
}

/** Walks to the front of an item and faces it. `side` shifts along its width. */
export function* walkToFront(pet, item, status, { side = 0, gap = 0.42 } = {}) {
  yield standInFrontOf(pet, item, side, item.F.d / 2 + gap);
  setStatus(pet, status);
  holdPose(pet, 'snoop', angleToPoint(pet, item));
}

/** A point on the item, given in its own coordinates. */
export const pointOn = (item, x, y, z) => item.o.localToWorld(vec3(x, y, z));

/** One tap with a front paw. */
export function* tapWithPaw(pet, item) {
  holdPose(pet, 'five', angleToPoint(pet, item));
  yield seconds(0.4);
  sound.pop();
}

export function* enjoy(pet, joy, particle = 'heart') {
  pet.delight = 0.8;
  changeNeed(pet, 'joy', joy);
  emitParticles(particle, pet.headPos(), 3);
  yield seconds(1);
}

export function* leave(pet) {
  yield seconds(0.3);
  yield* climbOff(pet);
}

/** Tilts the head for a moment, the way a puzzled pet does. */
export function tiltHead(pet, duration, angle) {
  pet.headTiltTimer = duration;
  pet.headTiltAngle = angle;
}
