import { activityProps } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { chancePerFrame, randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { PI, TAU, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export function* goSledding(pet) {
  const s = activityProps.sled;
  s.visible = true;
  s.position.set(-2.4, 0, -0.5);
  s.rotation.y = 1.2;
  walkTo(pet, -1.7, -0.1, true);
  yield untilStill(pet);
  pet.free = true;
  pet.leap(-2.4, 0.19, -0.5);
  yield () => !pet.leapArc;
  pet.ride = 1;
  holdPose(pet, pet.model.cat ? 'loaf' : 'sit', 1.2, null);
  say('Hold on tight, ' + pet.data.name + '!');
  yield seconds(1);
  const T = 4.6;
  for (let t = 0; t < T; t += clock.frameSeconds) {
    const k = smoothstep(0, 1, t / T);
    const x = -2.4 + k * 4.4;
    const z = -0.5 + k * 1.5 + Math.sin(k * TAU) * 0.4;
    const dx = 4.4;
    const dz = 1.5 + Math.cos(k * TAU) * TAU * 0.4;
    const y = Math.atan2(dx, dz);
    s.position.set(x, Math.abs(Math.sin(t * 9)) * 0.012, z);
    s.rotation.y = y;
    s.rotation.z = Math.sin(t * 2.6) * 0.07;
    pet.pos.set(x, 0.19 + s.position.y, z);
    pet.yaw = pet.wantYaw = y;
    pet.v = 0;
    pet.earVelocity += clock.frameSeconds * 4;
    pet.delight = pet.model.cat ? 0 : 0.9;
    if (chancePerFrame(0.5 * Math.sin(k * PI))) {
      emitParticles('snow', vec3(x - Math.sin(y) * 0.5, 0.1, z - Math.cos(y) * 0.5), 1, {
        z: 0.1,
        g: 2.5,
        vy: 0.9,
      });
    }
    if (chancePerFrame(0.05)) {
      sound.tone(randomBetween(520, 460), randomBetween(380, 320), 0.16, 'sine', 0.05);
    }
    yield seconds(0);
  }
  sound.yay();
  emitParticles('star', pet.headPos(), 5);
  changeNeed(pet, 'joy', 10);
  say(
    pet.model.cat
      ? pet.data.name + ' did not blink once. Not once.'
      : 'Again! Again! ' + pet.data.name + ' loved that.',
  );
  yield seconds(1.6);
  pet.ride = 0;
  pet.leap(pet.pos.x - 0.7, 0, 1.5);
  yield () => !pet.leapArc;
}
