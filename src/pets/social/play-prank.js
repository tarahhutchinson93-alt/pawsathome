import { sound } from '../../audio/sound-effects.js';
import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, mouthAt, restBone, setStatus, toyMesh } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { hasPersonality } from '../personality/personas.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* playPrank(petA, petB) {
  const o = (petB.toy = toyMesh('bone'));
  setStatus(petB, 'minding their own business');
  holdPose(petB, 'lie');
  for (let t = 0; t < 0.8; t += clock.frameSeconds) {
    restBone(petB, o, o.position, o.rotation.y, 1);
    yield seconds(0);
  }
  holdPose(petB, 'gnaw');
  const q = freeCell(
    petB.pos.x - Math.sin(petB.yaw) * 0.9 + randomBetween(0.4, -0.4),
    petB.pos.z - Math.cos(petB.yaw) * 0.9,
  );
  setStatus(petA, 'being very quiet');
  walkTo(petA, q[0], q[1], false, 'crouch');
  while (petA.activity === 'walk') {
    restBone(petB, o, o.position, o.rotation.y, 1);
    yield seconds(0);
  }
  holdPose(petA, 'crouch', angleTo(petA, petB.pos), petB.headPos());
  petA.wiggleTimer = 0.8;
  for (let t = 0; t < 1; t += clock.frameSeconds) {
    restBone(petB, o, o.position, o.rotation.y, 1);
    yield seconds(0);
  }
  const f = freeCell(petB.pos.x + Math.sin(petB.yaw) * 0.8, petB.pos.z + Math.cos(petB.yaw) * 0.8);
  walkTo(petA, f[0], f[1], true);
  yield untilStill(petA);
  petB.toy = null;
  petA.toy = o;
  sound.pop();
  holdPose(petB, 'sit', angleTo(petB, petA.pos), petA.headPos());
  petB.headTiltTimer = 1;
  petB.headTiltAngle = 0.4;
  const run = function* (n) {
    for (let i = 0; i < n; i++) {
      const r = freeSpot(petA, randomBetween(2.6, -2.6), randomBetween(1.7, -0.6));
      walkTo(petA, r[0], r[1], true);
      if (i === 0 && hasPersonality(petB, 'playful', 'brave', 'mischief')) {
        walkTo(petB, r[0] - 0.6, r[1], true);
      }
      while (petA.activity === 'walk') {
        o.position.copy(mouthAt(petA));
        o.rotation.set(0, petA.yaw, 0);
        yield seconds(0);
      }
    }
  };
  if (hasPersonality(petB, 'playful', 'brave', 'mischief')) {
    yield* run(3);
    yield untilStill(petB);
    holdPose(petA, 'bow');
    holdPose(petB, 'bow');
    petB.open(0.3);
    sound.voice(petB);
    petA.delight = petB.delight = 1;
    yield seconds(1.4);
    return petA.data.name + ' stole the bone, and ' + petB.data.name + ' loved every second of the chase.';
  }
  yield* run(1);
  holdPose(petA, 'lie', angleTo(petA, petB.pos), petB.headPos());
  if (hasPersonality(petB, 'proud')) {
    holdPose(petB, 'groom', petB.yaw + 2);
    yield seconds(2.6);
    return petB.data.name + ' didn’t want that bone anyway. Clearly.';
  }
  if (hasPersonality(petB, 'fearful')) {
    petB.fear = 0.7;
    holdPose(petB, 'crouch');
    yield seconds(2);
    o.position.copy(mouthAt(petA));
    holdPose(petA, 'snoop');
    yield seconds(0.6);
    return petA.data.name + ' felt a bit bad about it, and ' + petB.data.name + ' got the bone back later.';
  }
  if (hasPersonality(petB, 'sleepy')) {
    petB.yawn();
    holdPose(petB, 'sleep');
    yield seconds(2.5);
    return petB.data.name + ' slept through the entire robbery.';
  }
  holdPose(petB, 'sit', null, camera3d.position);
  petB.open(0.4);
  sound.voice(petB);
  yield seconds(1.8);
  return petA.data.name + ' has the bone. ' + petB.data.name + ' would like to file a complaint.';
}
