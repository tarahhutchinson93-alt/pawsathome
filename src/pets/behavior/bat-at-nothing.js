import { sound } from '../../audio/sound-effects.js';
import { clamp, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed } from '../../game/session.js';
import { blocked, navGrid } from '../../house/pathfinding.js';
import { angleTo, setStatus, toyMesh } from './furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* batAtNothing(pet) {
  const o = (pet.toy = toyMesh('ball'));
  setStatus(pet, 'chasing a ball');
  o.position.set(pet.pos.x + Math.sin(pet.yaw) * 0.7, 0.085, pet.pos.z + Math.cos(pet.yaw) * 0.7);
  let vx = 0;
  let vz = 0;
  for (let n = 0; n < (pet.model.cat ? 6 : 4); n++) {
    if (pet.model.cat) {
      holdPose(pet, 'crouch', angleTo(pet, o.position), o.position);
      pet.wiggleTimer = 0.4;
      yield seconds(0.55);
      holdPose(pet, 'five');
      yield seconds(0.16);
    }
    const a = pet.yaw + randomBetween(0.9, -0.9);
    vx = Math.sin(a) * 2.1;
    vz = Math.cos(a) * 2.1;
    sound.tone(300, 220, 0.05, 'sine', 0.1);
    for (let t = 0; t < 1.5; t += clock.frameSeconds) {
      const x = o.position.x + vx * clock.frameSeconds;
      const z = o.position.z + vz * clock.frameSeconds;
      if (blocked(x, o.position.z) || x < navGrid.b.x0 || x > navGrid.b.x1) {
        vx *= -0.8;
      } else {
        o.position.x = x;
      }
      if (blocked(o.position.x, z) || z < navGrid.b.z0 || z > navGrid.b.z1) {
        vz *= -0.8;
      } else {
        o.position.z = z;
      }
      vx *= 0.975 ** (clock.frameSeconds * 30);
      vz *= 0.975 ** (clock.frameSeconds * 30);
      o.rotation.x += vz * 12 * clock.frameSeconds;
      o.rotation.z -= vx * 12 * clock.frameSeconds;
      const d = Math.hypot(o.position.x - pet.pos.x, o.position.z - pet.pos.z);
      pet.activity = 'do';
      pet.pose = 'stand';
      pet.fast = true;
      pet.look = o.position;
      pet.wantYaw = angleTo(pet, o.position);
      pet.forcedSpeed = clamp((d - 0.55 * pet.root.scale.x) * 3, 0, 2.5);
      yield seconds(0);
    }
    pet.forcedSpeed = 0;
  }
  changeNeed(pet, 'joy', 8);
  changeNeed(pet, 'energy', -3);
}
