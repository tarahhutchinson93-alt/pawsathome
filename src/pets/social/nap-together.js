import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { setStatus } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { midpoint } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* napTogether(petA, petB) {
  let c = [petB.pos.x, petB.pos.z];
  if (petB.pos.y > 0.05) {
    c = freeSpot(petA, petA.pos.x, petA.pos.z);
  } else {
    c = freeCell(...c);
  }
  walkTo(petB, ...c);
  yield untilStill(petB);
  holdPose(petB, 'lie', randomBetween(0.5, -0.5));
  yield seconds(0.5);
  const s = petA.pos.x < petB.pos.x ? -1 : 1;
  const w = 0.18 * (petA.root.scale.x + petB.root.scale.x) + 0.04;
  const x = petB.pos.x + Math.cos(petB.yaw) * w * s;
  const z = petB.pos.z - Math.sin(petB.yaw) * w * s;
  walkTo(petA, petB.pos.x + Math.cos(petB.yaw) * 0.95 * s, petB.pos.z - Math.sin(petB.yaw) * 0.95 * s);
  yield untilStill(petA);
  holdPose(petA, 'snoop', petB.yaw - s * 1.2);
  yield seconds(0.7);
  petA.wantYaw = petB.yaw + s * 0.12;
  petA.nudge(x, z, 0.8);
  yield seconds(0.9);
  holdPose(petA, 'lie');
  petB.wantYaw = petB.yaw;
  yield seconds(0.6);
  petA.yawn();
  yield seconds(1.4);
  for (const pet of [petA, petB]) {
    holdPose(pet, 'sleep');
    pet.isDozing = true;
    setStatus(pet, 'cuddled up');
  }
  petA.nn = 1;
  for (let i = 0; i < 12; i++) {
    emitParticles(
      'z',
      pick([petA, petB])
        .headPos()
        .add(vec3(0.1, 0.12, 0)),
      1,
      {
        z: 0.17,
      },
    );
    if (i % 4 === 1) {
      emitParticles('heart', midpoint(petA, petB, 0.5), 1);
    }
    changeNeed(petA, 'energy', 3.5);
    changeNeed(petB, 'energy', 3.5);
    yield seconds(1.5);
  }
  petA.isDozing = petB.isDozing = false;
  holdPose(petB, 'stretch');
  petB.yawn();
  yield seconds(1.5);
  holdPose(petA, 'stretch');
  yield seconds(1.5);
  return petA.data.name + ' and ' + petB.data.name + ' slept in a heap.';
}
