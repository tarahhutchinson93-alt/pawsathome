import { sound } from '../../audio/sound-effects.js';
import { lerp } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed } from '../../game/session.js';
import { climbOff, setStatus } from './furniture-use.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* goDownSlide(pet, it) {
  const r = it.o.rotation.y;
  const [x, z] = localPoint(it.o, -1.55, 0);
  walkTo(pet, x, z, true);
  yield untilStill(pet);
  pet.off0 = localPoint(it.o, 1.75, 0);
  pet.free = true;
  const [a, b] = localPoint(it.o, -0.72, 0);
  const [c, d] = localPoint(it.o, 1.12, 0);
  if (pet.model.cat) {
    holdPose(pet, 'crouch', r + Math.PI / 2);
    yield seconds(0.5);
  }
  pet.leap(a, 0.96, b);
  yield () => !pet.leapArc;
  holdPose(pet, 'sit', r + Math.PI / 2, null);
  setStatus(pet, 'on the slide');
  yield seconds(1);
  pet.ride = 1;
  for (let t = 0; t < 1; t += clock.frameSeconds) {
    const k = t * t;
    pet.pos.set(lerp(a, c, k), lerp(0.93, 0.1, Math.min(1, k * 1.02)), lerp(b, d, k));
    pet.delight = pet.model.cat ? 0 : 0.9;
    yield seconds(0);
  }
  pet.ride = 0;
  sound.tone(500, 900, 0.2, 'sine', 0.12);
  if (!pet.model.cat) {
    sound.voice(pet);
  }
  yield* climbOff(pet);
  changeNeed(pet, 'joy', 9);
  pet.wiggleTimer = 0.6;
  yield seconds(0.5);
}
