import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { climbOff, climbOn, setStatus } from '../behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

export function* burrowyAlone(pet) {
  const y = session.place === 'yard';
  const it =
    !y &&
    roomState.items.find(
      (i) => ['bed', 'cushion', 'rug', 'laundry', 'sofa'].includes(i.k) && !i.busy && !i.F.flat,
    );
  if (it && it.F.sp && it.F.h < 0.3) {
    yield* climbOn(pet, it, 0, 0, it.F.h);
  }
  setStatus(pet, 'digging for treasure');
  holdPose(pet, 'dig');
  for (let i = 0; i < 9; i++) {
    if (y) {
      emitParticles('dirt', vec3(pet.pos.x, 0.1, pet.pos.z + 0.25), 2, {
        z: 0.07,
        g: 4,
        vy: 1.2,
      });
    }
    sound.tone(randomBetween(210, 160), 110, 0.05, 'triangle', 0.04);
    pet.wantYaw += randomBetween(0.3, -0.3);
    yield seconds(0.26);
  }
  holdPose(pet, 'boop');
  yield seconds(0.6);
  holdPose(pet, 'curl');
  changeNeed(pet, 'joy', 7);
  if (pet === session.selectedPet) {
    say(
      pet.data.name +
        (y ? ' is certain something lives down there.' : ' has improved the bed. It needed a hole.'),
    );
  }
  yield seconds(4);
  if (it && pet.off0) {
    yield* climbOff(pet);
  }
}
