import { activityProps } from './base-activities.js';
import { drawArt, hangPainting } from './paw-painting.js';
import { sound } from '../../audio/sound-effects.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';
import { STUDIO_PALETTE } from '../../wardrobe/design-studio.js';

export function* makePawPainting(pet) {
  props.easel.visible = true;
  const L = [];
  const cs = [pick(STUDIO_PALETTE), pick(STUDIO_PALETTE), pick(STUDIO_PALETTE)];
  drawArt(L);
  activityProps.artOn = true;
  walkTo(pet, -1.25, 0.75, true);
  yield untilStill(pet);
  holdPose(pet, 'sniff', Math.PI / 2);
  yield seconds(0.8);
  say(pet.data.name + ' has paint on every paw. Here goes…');
  let last = 0;
  let n = 0;
  for (const [x, z] of [
    [-0.4, 0.3],
    [0.4, 0.2],
    [0.45, 1.2],
    [-0.3, 1.3],
    [-0.45, 0.7],
    [0.2, 0.75],
    [0.5, 0.4],
    [0, 1],
  ]) {
    walkTo(pet, x + randomBetween(0.12, -0.12), z + randomBetween(0.1, -0.1));
    while (pet.activity === 'walk') {
      last += clock.frameSeconds;
      if (last > 0.2) {
        last = 0;
        const s = n++ % 2 ? 1 : -1;
        const px = pet.pos.x + Math.cos(pet.yaw) * s * 0.1;
        const pz = pet.pos.z - Math.sin(pet.yaw) * s * 0.1;
        const u = px / 1.64 + 0.5;
        const v = (pz - 0.75) / (1.94 * 0.82) + 0.5;
        if (u > 0.05 && u < 0.95 && v > 0.05 && v < 0.95 && L.length < 70) {
          L.push([+u.toFixed(3), +v.toFixed(3), +(Math.PI - pet.yaw).toFixed(2), cs[((n / 5) | 0) % 3]]);
          drawArt(L);
          sound.tone(randomBetween(520, 380), randomBetween(300, 240), 0.05, 'sine', 0.12);
        }
      }
      yield seconds(0);
    }
  }
  walkTo(pet, 1.3, 0.8);
  yield untilStill(pet);
  holdPose(pet, 'sit', -0.4, camera3d.position);
  pet.delight = 1;
  emitParticles('star', vec3(0, 0.6, 0.8), 8, {
    sp: 4,
  });
  sound.yay();
  changeNeed(pet, 'joy', 9);
  changeNeed(pet, 'clean', -5);
  savedGame.art = L;
  hangPainting();
  saveGame();
  say('A masterpiece! It’s hanging on the wall above the plant.');
  yield seconds(3.4);
}
