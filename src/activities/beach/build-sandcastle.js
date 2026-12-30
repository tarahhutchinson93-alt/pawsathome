import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* buildSandcastle(pet) {
  const c = OUTINGS.beach.castle;
  c.scale.set(1, 1, 1);
  walkTo(pet, 2.9, -0.35);
  yield untilStill(pet);
  holdPose(pet, 'snoop', Math.PI, c.position);
  yield seconds(1.3);
  if (pet.model.cat) {
    holdPose(pet, 'five');
    yield seconds(0.5);
  } else {
    holdPose(pet, 'bow');
    yield seconds(0.7);
  }
  for (let t = 0; t < 1; t += clock.frameSeconds * 1.875) {
    c.scale.set(1 + t * 0.35, 1 - t * 0.78, 1 + t * 0.35);
    yield seconds(0);
  }
  emitParticles('dirt', vec3(2.9, 0.3, -1.2), 10, {
    z: 0.12,
    g: 3,
    sp: 2,
  });
  sound.tone(180, 70, 0.2, 'triangle', 0.2);
  say(
    pet.model.cat
      ? pet.data.name + ' has inspected the castle. It failed.'
      : 'Oops! ' + pet.data.name + ' has remodelled the castle.',
  );
  holdPose(pet, 'dig');
  for (let i = 0; i < 6; i++) {
    emitParticles('dirt', vec3(pet.pos.x, 0.12, pet.pos.z + 0.2), 2, {
      z: 0.1,
      g: 4,
      vy: 1.3,
    });
    yield seconds(0.3);
  }
  holdPose(pet, 'sit', 0, camera3d.position);
  pet.delight = 0.7;
  changeNeed(pet, 'joy', 9);
  yield seconds(2);
  for (let t = 0; t < 1; t += clock.frameSeconds * 0.75) {
    c.scale.set(1.35 - t * 0.35, 0.22 + t * 0.78, 1.35 - t * 0.35);
    yield seconds(0);
  }
}
