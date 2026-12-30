import { howl } from '../../audio/howls-and-window-weather.js';
import { isAudioOn } from '../../audio/voices.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { petsHere } from '../../house/travel.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { careOf } from '../../pets/care/special-needs.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export function* shoutAtEcho(pet) {
  walkTo(pet, -0.6, -1.9, true);
  yield untilStill(pet);
  setStatus(pet, 'calling across the valley');
  holdPose(pet, 'sit', Math.PI * 0.98, vec3(-1, 3, -20));
  yield seconds(0.8);
  pet.open(pet.model.cat ? 0.9 : 1.8);
  pet.look = vec3(-1, 6, -14);
  const call = (v, at) => {
    if (isAudioOn()) {
      setTimeout(() => howl(pet, v), at);
    }
  };
  call(1, 0);
  call(0.34, 1500);
  call(0.14, 2900);
  call(0.06, 4200);
  yield seconds(2.4);
  pet.headTiltTimer = 1.4;
  pet.headTiltAngle = 0.4;
  say('…and the mountain answered!');
  yield seconds(2.2);
  for (const other of petsHere()) {
    if (other !== pet && !other.script && !other.model.cat && !careOf(other.data).deaf && chance(0.8)) {
      other.lookAt = other.look = vec3(-1, 5, -14);
      other.glanceTimer = 3;
      setTimeout(
        () => {
          other.open(1.4);
          if (isAudioOn()) {
            howl(other, 0.5, 0, 0.3, 1.04);
          }
        },
        randomBetween(900, 100),
      );
    }
  }
  yield seconds(2.6);
  pet.wantYaw = 0;
  pet.look = camera3d.position;
  pet.delight = 1;
  changeNeed(pet, 'joy', 10);
  if (pet === session.selectedPet) {
    say(
      careOf(pet.data).deaf
        ? pet.data.name + ' felt that one all the way down.'
        : pet.data.name + ' thinks there’s another ' + (pet.model.cat ? 'cat' : 'dog') + ' over there.',
    );
  }
  yield seconds(2);
}
