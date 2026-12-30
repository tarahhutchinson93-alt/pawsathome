import { lerp, smoothstep } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { angleTo, restBone, setStatus, toyMesh } from '../behavior/furniture-use.js';
import { bondPoints, directionTo } from './meetings.js';
import { midpoint, noseReach } from './together.js';
import { holdPose, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* shareSnack(petA, petB) {
  const o = (petA.toy = toyMesh('bone'));
  setStatus(petA, 'guarding a bone');
  holdPose(petA, 'lie', null, null);
  const put0 = () => restBone(petA, o, o.position, o.rotation.y, 1);
  for (let t = 0; t < 0.7; t += clock.frameSeconds) {
    put0();
    yield seconds(0);
  }
  holdPose(petA, 'gnaw');
  const k = directionTo(petB, petA);
  const r = noseReach(petA) + noseReach(petB) + 0.45;
  walkTo(petB, petA.pos.x - k[0] * r, petA.pos.z - k[1] * r);
  while (petB.activity === 'walk') {
    put0();
    yield seconds(0);
  }
  holdPose(petB, 'sit', angleTo(petB, petA.pos), petA.headPos());
  for (let t = 0; t < 1.6; t += clock.frameSeconds) {
    put0();
    yield seconds(0);
  }
  holdPose(petA, 'lie', null, petB.headPos());
  for (let t = 0; t < 1.3; t += clock.frameSeconds) {
    put0();
    yield seconds(0);
  }
  if (bondPoints(petA, petB) < 4) {
    petB.look = null;
    petB.wantYaw += 1.6;
    holdPose(petB, 'lie');
    holdPose(petA, 'gnaw');
    for (let t = 0; t < 3; t += clock.frameSeconds) {
      put0();
      yield seconds(0);
    }
    return petB.data.name + ' asked nicely. ' + petA.data.name + ' said not today.';
  }
  const s = [o.position.x, o.position.z];
  const e = directionTo(petA, petB);
  for (let t = 0; t < 1; t += clock.frameSeconds * 1.5) {
    o.position.x = lerp(s[0], petB.pos.x - e[0] * noseReach(petB) * 0.9, t);
    o.position.z = lerp(s[1], petB.pos.z - e[1] * noseReach(petB) * 0.9, t);
    o.position.y = Math.max(0.045, o.position.y - clock.frameSeconds);
    yield seconds(0);
  }
  holdPose(petB, 'lie');
  petB.delight = 0.6;
  emitParticles('heart', midpoint(petA, petB, 0.5), 3);
  holdPose(petA, 'sit');
  {
    const q = o.position.clone();
    const r = o.rotation.y;
    for (let t = 0; t < 4.2; t += clock.frameSeconds) {
      if (t > 0.7) {
        holdPose(petB, 'gnaw');
      }
      restBone(petB, o, q, r, smoothstep(0.6, 1.3, t));
      yield seconds(0);
    }
  }
  return petA.data.name + ' let ' + petB.data.name + ' have the bone. That’s real friendship.';
}
