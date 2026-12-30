import { sound } from '../../audio/sound-effects.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { petsHere } from '../../house/travel.js';
import { setStatus } from './furniture-use.js';
import { voicePitch } from '../growth/aging.js';
import { angleToCamera } from '../personality/persona-habits.js';
import { hasPersonality } from '../personality/personas.js';
import { noticeQuirk } from '../personality/quirks.js';
import { isPetFree } from '../social/together.js';
import { holdPose } from '../../scripting/script-runner.js';

export function* singAlone(pet) {
  setStatus(pet, 'singing');
  holdPose(pet, 'sit', angleToCamera(pet), vec3(pet.pos.x, 3, pet.pos.z + 2));
  const N = pet.model.cat ? [523, 587, 659, 587, 494] : [330, 392, 440, 392, 349];
  for (const f of N) {
    pet.open(0.75);
    const k = voicePitch(pet);
    sound.tone(f * k, f * k * 1.12, 0.62, 'sawtooth', 0.13, 0, [700, 1300, 900]);
    emitParticles('note', pet.headPos().add(vec3(0, 0.2, 0)), 1);
    yield seconds(0.72);
  }
  for (const other of petsHere()) {
    if (other !== pet && isPetFree(other) && hasPersonality(other, 'chatty', 'playful')) {
      setTimeout(() => {
        if (other.root.visible) {
          other.open(0.6);
          sound.voice(other);
        }
      }, 400);
    }
  }
  noticeQuirk(pet, 'singer');
  changeNeed(pet, 'joy', 8);
  yield seconds(0.8);
}
