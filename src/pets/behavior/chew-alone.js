import { sound } from '../../audio/sound-effects.js';
import { chancePerFrame, randomBetween, smoothstep } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed } from '../../game/session.js';
import { currentPlaceKey } from '../../house/travel.js';
import { clearYaw } from './decisions.js';
import { mouthAt, restBone, setStatus, toyMesh } from './furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { holdPose, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* chewAlone(pet) {
  const o = (pet.toy = toyMesh('bone'));
  setStatus(pet, 'chewing a bone');
  const s = freeSpot(pet, pet.pos.x + randomBetween(1, -1), pet.pos.z + randomBetween(0.6, -0.6));
  walkTo(pet, s[0], s[1]);
  while (pet.activity === 'walk') {
    o.position.copy(mouthAt(pet));
    o.rotation.y = pet.yaw;
    yield seconds(0);
  }
  holdPose(pet, 'lie', clearYaw(pet, randomBetween(1, -1)), null);
  for (let t = 0; t < 0.8; t += clock.frameSeconds) {
    o.position.copy(mouthAt(pet));
    o.rotation.y = pet.yaw;
    yield seconds(0);
  }
  holdPose(pet, 'gnaw');
  const T0 = randomBetween(15, 9);
  const q0 = o.position.clone();
  const r0 = o.rotation.y;
  for (let t = 0; t < T0; t += clock.frameSeconds) {
    const k = smoothstep(0, 0.5, t);
    restBone(pet, o, q0, r0, k);
    if (chancePerFrame(0.03) && pet.loc === currentPlaceKey()) {
      sound.tone(randomBetween(260, 180), 90, 0.04, 'square', 0.04);
    }
    yield seconds(0);
  }
  changeNeed(pet, 'joy', 7);
}
