import { sound } from '../../audio/sound-effects.js';
import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { chatter } from '../../pets/behavior/furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* watchDucks(pet) {
  const O = OUTINGS.park;
  if (!O.crit[1]) {
    return;
  }
  walkTo(pet, 2.6, -1.7, false, pet.model.cat ? 'crouch' : null);
  yield untilStill(pet);
  const c = O.crit[0].o.position;
  holdPose(pet, pet.model.cat ? 'crouch' : 'snoop', Math.atan2(c.x - pet.pos.x, c.z - pet.pos.z), c);
  yield seconds(1.4);
  pet.wiggleTimer = 1;
  if (pet.model.cat) {
    chatter(pet);
  }
  yield seconds(1);
  walkTo(pet, 3.2, -2.2, true);
  yield untilStill(pet);
  for (const q of O.crit) {
    if (q.k === 'duck') {
      q.t = 5 - Math.random() * 0.3;
    }
  }
  for (let i = 0; i < 4; i++) {
    sound.tone(
      randomBetween(420, 340),
      randomBetween(300, 240),
      0.09,
      'sawtooth',
      0.09,
      i * 0.12,
      [900, 1300, 800],
    );
  }
  if (!pet.model.cat) {
    sound.voice(pet);
  }
  say('Quack! Off they go. They’ll be back in a minute.');
  holdPose(pet, 'sit', Math.atan2(c.x - pet.pos.x, c.z - pet.pos.z));
  for (let t = 0; t < 3.4; t += clock.frameSeconds) {
    pet.look = O.crit[1].o.position;
    yield seconds(0);
  }
  pet.headTiltTimer = 1.5;
  pet.headTiltAngle = 0.35;
  changeNeed(pet, 'joy', 9);
  yield seconds(1.4);
}
