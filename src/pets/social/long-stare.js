import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, restBone, setStatus, toyMesh } from '../behavior/furniture-use.js';
import { hasPersonality } from '../personality/personas.js';
import { chemistry } from './chemistry.js';
import { holdPose, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* longStare(petA, petB) {
  const o = (petB.toy = toyMesh('bone'));
  setStatus(petB, 'having a snack');
  setStatus(petA, 'just looking');
  holdPose(petB, 'lie');
  for (let t = 0; t < 0.8; t += clock.frameSeconds) {
    restBone(petB, o, o.position, o.rotation.y, 1);
    yield seconds(0);
  }
  holdPose(petB, 'gnaw');
  for (const g of [1.4, 1, 0.75]) {
    const s = petB.pos.x > petA.pos.x ? -1 : 1;
    const q = freeCell(petB.pos.x + s * g, petB.pos.z + 0.3);
    walkTo(petA, q[0], q[1]);
    while (petA.activity === 'walk') {
      restBone(petB, o, o.position, o.rotation.y, 1);
      yield seconds(0);
    }
    holdPose(petA, 'sit', angleTo(petA, petB.pos), petB.headPos());
    for (let t = 0; t < 1.1; t += clock.frameSeconds) {
      restBone(petB, o, o.position, o.rotation.y, 1);
      yield seconds(0);
    }
  }
  emitParticles('drop', petA.headPos().add(vec3(0, -0.2, 0.1)), 2, {
    z: 0.05,
    g: 3,
  });
  if (hasPersonality(petB, 'gentle', 'loving') || chemistry(petA, petB) > 0.7) {
    petB.toy = null;
    petA.toy = o;
    holdPose(petB, 'sit', null, petA.headPos());
    holdPose(petA, 'lie');
    yield seconds(0.4);
    holdPose(petA, 'gnaw');
    for (let t = 0; t < 3; t += clock.frameSeconds) {
      restBone(petA, o, o.position, o.rotation.y, 1);
      yield seconds(0);
    }
    petA.delight = 0.8;
    changeNeed(petA, 'food', 4);
    return petB.data.name + ' couldn’t take the eyes any more and gave ' + petA.data.name + ' the bone.';
  }
  holdPose(petB, 'gnaw', petB.yaw + 2.6);
  for (let t = 0; t < 2.2; t += clock.frameSeconds) {
    restBone(petB, o, o.position, o.rotation.y, 1);
    yield seconds(0);
  }
  petA.open(0.4);
  sound.voice(petA);
  yield seconds(1);
  return petB.data.name + ' turned around. ' + petA.data.name + ' can still smell it, though.';
}
