import { howl } from '../../audio/howls-and-window-weather.js';
import { speak } from '../../audio/voices.js';
import { vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { petsHere } from '../../house/travel.js';
import { setStatus } from '../behavior/furniture-use.js';
import { careOf } from '../care/special-needs.js';
import { freeSpot } from '../movement/personal-space.js';
import { drive } from './breed-drives.js';
import { angleToCamera } from './persona-habits.js';
import { isPetFree } from '../social/together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export function* howlyAlone(pet) {
  const q = freeSpot(pet, pet.pos.x, pet.pos.z);
  walkTo(pet, q[0], q[1]);
  yield untilStill(pet);
  setStatus(pet, 'having a good howl');
  holdPose(pet, 'sit', angleToCamera(pet));
  yield seconds(0.5);
  pet.look = vec3(pet.pos.x, 3.5, pet.pos.z + 2);
  pet.open(2);
  if (pet.model.cat) {
    speak(pet, 'chatty');
  } else {
    howl(pet, pet === session.selectedPet ? 0.9 : 0.5);
  }
  yield seconds(2.6);
  for (const o of petsHere()) {
    if (
      o !== pet &&
      isPetFree(o) &&
      !o.model.cat &&
      !careOf(o.data).deaf &&
      drive(o.data).talk > 0.4 &&
      chance(0.7)
    ) {
      holdPose(o, 'sit');
      o.activity = 'idle';
      o.t = 3;
      o.open(1.6);
      howl(o, 0.45, 0.25, 0.2, 1.03);
    }
  }
  pet.look = camera3d.position;
  pet.headTiltTimer = 1;
  pet.headTiltAngle = 0.3;
  changeNeed(pet, 'joy', 9);
  if (pet === session.selectedPet) {
    say(pet.data.name + ' had something to say, and said all of it.');
  }
  yield seconds(1.8);
}
