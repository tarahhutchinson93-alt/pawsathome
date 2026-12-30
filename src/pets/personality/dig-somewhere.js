import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { sphere } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { setStatus } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { angleToCamera } from './persona-habits.js';
import { noseReach } from '../social/together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { season } from '../../state/season.js';
import { session } from '../../state/session.js';

export /* outdoors, on their own */
function* digSomewhere(pet) {
  const m = sphere(0.3, matte(season.isWinter ? '#dfe9f4' : '#a5744a'), 0, 0, 0, 1.2, 0.35, 0.9);
  const q = freeSpot(
    pet,
    randomBetween(walkableBounds().x1, walkableBounds().x0),
    randomBetween(walkableBounds().z1, walkableBounds().z0),
  );
  setStatus(pet, 'digging a hole');
  walkTo(pet, q[0], q[1], false, 'sniff');
  yield untilStill(pet);
  holdPose(pet, 'sniff');
  yield seconds(0.9);
  const f = noseReach(pet) * 0.85;
  const x = pet.pos.x + Math.sin(pet.yaw) * f;
  const z = pet.pos.z + Math.cos(pet.yaw) * f;
  m.position.set(x, 0, z);
  m.scale.setScalar(0.05);
  m.userData.s = 1;
  m.userData.g = 1;
  m.userData.fl = 0;
  scene.add(m);
  pet.mnd = m;
  holdPose(pet, 'dig');
  for (let i = 0; i < 13; i++) {
    const k = (i + 1) / 13;
    m.scale.set(1.3 * k, 0.4 * k, k);
    emitParticles('dirt', vec3(x - Math.sin(pet.yaw) * 0.3, 0.12, z - Math.cos(pet.yaw) * 0.3), 2, {
      z: 0.1,
      g: 4,
      vy: 1.3,
      sp: 1.2,
    });
    if (i % 2) {
      sound.tone(randomBetween(150, 110), 70, 0.06, 'square', 0.035);
    }
    yield seconds(0.27);
  }
  holdPose(pet, 'snoop');
  yield seconds(0.7);
  if (chancePerFrame(6) && chance(0.4)) {
    earnCoins(REWARDS.digSomewhere.coins, 'digs', REWARDS.digSomewhere.cooldownSeconds);
    if (pet === session.selectedPet) {
      say(pet.data.name + ' dug up a coin, all by themselves.');
    }
    pet.delight = 0.8;
  }
  changeNeed(pet, 'joy', 7);
  changeNeed(pet, 'clean', -5);
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  yield seconds(1.6);
}
