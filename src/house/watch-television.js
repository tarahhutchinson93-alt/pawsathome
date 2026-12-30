import { sound } from '../audio/sound-effects.js';
import { randomBetween, vec3 } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { changeNeed, say } from '../game/session.js';
import { isStillUsing, pokeItem, screenMaterial, worldPoint } from './smart-furniture.js';
import { angleTo, chatter, setStatus } from '../pets/behavior/furniture-use.js';
import { careOf } from '../pets/care/special-needs.js';
import { holdPose } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';

export function* watchTelevision(pet, it) {
  const u = it.o.userData.tv;
  const c = careOf(pet.data);
  yield screenMaterial(pet, it, randomBetween(0.3, -0.3), it.F.d / 2 + 0.8);
  const yw = () => angleTo(pet, it.o.position);
  u.on = clock.now + 16;
  holdPose(pet, 'sit', yw(), worldPoint(it, 1));
  setStatus(pet, c.blind ? 'listening to the birds' : 'watching bird TV');
  for (let i = 0; i < 9; i++) {
    pet.look = vec3(it.o.position.x + Math.sin(clock.now * 0.5) * 0.35, 1.05, it.o.position.z);
    if (i % 2 === 0 && chance(0.8)) {
      for (const j of [0, 0.12, 0.24]) {
        sound.tone(randomBetween(3000, 2400), randomBetween(3200, 2600), 0.07, 'sine', 0.035, j);
      }
    }
    if (pet.model.cat) {
      if (i === 3) {
        chatter(pet);
      }
      if (i === 5 && !c.blind) {
        holdPose(pet, 'reach', yw(), worldPoint(it, 1));
        pet.hop(0.1);
        yield seconds(0.5);
        pokeItem(it, 0.7);
        sound.tone(700, 500, 0.05, 'sine', 0.1);
        if (isStillUsing(pet)) {
          say(pet.data.name + ' caught a bird! It was glass.');
        }
        holdPose(pet, 'sit', yw(), worldPoint(it, 1));
      }
    } else if (i === 2 || i === 6) {
      pet.headTiltTimer = 1;
      pet.headTiltAngle = i === 2 ? 0.35 : -0.35;
      if (i === 6) {
        pet.open(0.2);
        sound.voice(pet);
      }
    }
    yield seconds(1.35);
  }
  changeNeed(pet, 'joy', 8);
}
