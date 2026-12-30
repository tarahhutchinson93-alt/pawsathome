import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { say } from '../../game/session.js';
import { angleTo, approach, setStatus } from './furniture-use.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export function* plantOnFurniture(pet, it) {
  const a = approach(it);
  walkTo(pet, a[0], a[1], false, pet.model.cat ? null : 'sniff');
  yield untilStill(pet);
  holdPose(pet, pet.model.cat ? 'boop' : 'sniff', angleTo(pet, it.o.position));
  yield seconds(1);
  if (pet.model.cat) {
    setStatus(pet, 'nibbling the plant');
    for (let i = 0; i < 5; i++) {
      it.o.userData.nib = clock.now + 0.3;
      pet.open(0.15);
      sound.crunch();
      if (i % 2) {
        emitParticles('leaf', vec3(it.o.position.x, 0.7, it.o.position.z), 1, {
          z: 0.08,
          g: 2,
        });
      }
      yield seconds(0.5);
    }
    if (pet === session.selectedPet) {
      say(pet.data.name + '! Not the plant…');
    }
    holdPose(pet, 'sit', null, camera3d.position);
    pet.slowBlink();
  }
  yield seconds(1.6);
}
