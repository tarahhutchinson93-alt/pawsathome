import { activityProps } from './base-activities.js';
import { PIANO_NOTES } from './music-and-play.js';
import { sound } from '../../audio/sound-effects.js';
import { lerp, perFrameBlend, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* playPiano(pet) {
  activityProps.piano.visible = true;
  walkTo(pet, -1.75, 0.85, true);
  yield untilStill(pet);
  holdPose(pet, 'sniff', Math.PI / 2);
  yield seconds(0.7);
  say(pet.data.name + ' is about to play you something.');
  let k0 = -1;
  for (const x of [1.3, -1, 0.2, -0.6, 1.1, 1.8]) {
    if (pet.model.cat) {
      walkTo(pet, x, 0.85);
    } else {
      walkTo(pet, x, 0.85, chance(0.4));
    }
    while (pet.activity === 'walk') {
      const i = Math.round((pet.pos.x + 1.17) / 0.26);
      activityProps.keys.forEach((k, j) => {
        const on = j === i;
        k.position.y = lerp(k.position.y, on ? 0.018 : 0.04, perFrameBlend(0.4));
        k.material.color.set(on ? '#ffd06b' : '#fffaf0');
      });
      if (i !== k0 && i >= 0 && i < 10) {
        k0 = i;
        sound.tone(PIANO_NOTES[i], PIANO_NOTES[i], 0.5, 'triangle', 0.2);
        sound.tone(PIANO_NOTES[i] * 2, PIANO_NOTES[i] * 2, 0.3, 'sine', 0.05);
        if (chance(0.4)) {
          emitParticles('note', pet.headPos().add(vec3(0, 0.2, 0)), 1);
        }
      }
      yield seconds(0);
    }
  }
  holdPose(pet, 'sit', -0.3, camera3d.position);
  pet.delight = 1;
  changeNeed(pet, 'joy', 8);
  sound.yay();
  emitParticles('note', pet.headPos(), 5, {
    sp: 2,
  });
  say('Encore! ' + pet.data.name + ' takes a bow.');
  yield seconds(1);
  holdPose(pet, 'bow', 0);
  yield seconds(1.8);
}
