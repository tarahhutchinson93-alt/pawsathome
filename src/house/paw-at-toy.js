import { sound } from '../audio/sound-effects.js';
import { randomBetween, vec3 } from '../core/helpers.js';
import { seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d } from '../engine/renderer.js';
import { changeNeed, say } from '../game/session.js';
import { TV_CHANNELS, TV_SONG, isStillUsing, screenMaterial } from './smart-furniture.js';
import { setStatus } from '../pets/behavior/furniture-use.js';
import { careOf } from '../pets/care/special-needs.js';
import { angleToCamera } from '../pets/personality/persona-habits.js';
import { holdPose, localPoint } from '../scripting/script-runner.js';

export function* pawAtToy(pet, it) {
  const u = it.o.userData.keys;
  const yw = it.o.rotation.y + Math.PI;
  const c = careOf(pet.data);
  yield screenMaterial(pet, it, 0, it.F.d / 2 + 0.4);
  setStatus(pet, 'playing the piano');
  const pro = (pet.data.pno = (pet.data.pno || 0) + 1) > 5;
  const S1 = pro
    ? TV_SONG
    : Array.from(
        {
          length: 12,
        },
        () => (Math.random() * 8) | 0,
      );
  for (let i = 0; i < S1.length; i++) {
    const k = S1[i];
    const b = u[k];
    if (i % 2 === 0) {
      holdPose(
        pet,
        'five',
        yw + (k - 3.5) * 0.05,
        vec3(...((q) => [q[0], 0.25, q[1]])(localPoint(it.o, b.position.x, 0.1))),
      );
    }
    b.position.y = 0.185;
    b.material.color.set(['#f29ab0', '#f6c86a', '#a9d3b0', '#8fc7f0'][k % 4]);
    sound.tone(TV_CHANNELS[k], TV_CHANNELS[k], 0.35, 'triangle', 0.18);
    sound.tone(TV_CHANNELS[k] / 2, TV_CHANNELS[k] / 2, 0.4, 'sine', 0.07);
    emitParticles('note', b.getWorldPosition(vec3(0, 0, 0)).add(vec3(0, 0.5, 0)), 1, {
      z: 0.13,
    });
    yield seconds(0.2);
    b.position.y = 0.21;
    b.material.color.set('#fffaf0');
    yield pro ? 0.2 : randomBetween(0.3, 0.08);
    if (i % 4 === 3) {
      holdPose(pet, 'sit', yw);
    }
  }
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  pet.delight = 0.8;
  changeNeed(pet, 'joy', 9);
  if (isStillUsing(pet)) {
    say(
      c.deaf
        ? pet.data.name + ' plays by feel, and feels every note.'
        : pro
          ? 'That was an actual song! ' + pet.data.name + ' takes a bow.'
          : pet.data.name + ' plays with great feeling. Keep practicing, it turns into a real tune.',
    );
  }
  yield seconds(1.6);
}
