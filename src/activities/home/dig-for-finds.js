import { DIG_FINDS, activityProps, coinText, showBuriedFinds } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { mouthAt } from '../../pets/behavior/furniture-use.js';
import { noseReach } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';

export function* digForFinds(pet) {
  const x = randomBetween(1.7, -1.7);
  const z = randomBetween(1.2, 0.2);
  walkTo(pet, x - noseReach(pet) * 0.75, z, true, pet.model.cat ? null : 'sniff');
  yield untilStill(pet);
  holdPose(pet, 'dig', Math.PI / 2, null);
  props.digMound.visible = true;
  props.digMound.position.set(x + 0.16, 0, z);
  props.digMound.scale.setScalar(0.1);
  for (let i = 0; i < 12; i++) {
    const k = (i + 1) / 12;
    props.digMound.scale.set(1.3 * k, 0.4 * k, 1 * k);
    emitParticles('dirt', vec3(x - 0.1, 0.15, z), 2, {
      z: 0.11,
      g: 4,
      vy: 1.4,
      sp: 1.3,
    });
    sound.tone(randomBetween(160, 110), 70, 0.06, 'square', 0.06);
    yield pet.model.cat ? 0.32 : 0.24;
  }
  holdPose(pet, 'sit', 0, camera3d.position);
  pet.delight = 0.8;
  const left = DIG_FINDS.map((_, i) => i).filter((i) => !savedGame.finds.includes(i));
  if (left.length && chance(0.55)) {
    const i = pick(left);
    savedGame.finds.push(i);
    showBuriedFinds();
    const o = DIG_FINDS[i][1]();
    o.scale.setScalar(1.5);
    o.position.set(x + 0.1, 0.08, z + 0.15);
    scene.add(o);
    activityProps.found = o;
    sound.yay();
    emitParticles('star', o.position, 8, {
      sp: 2,
    });
    earnCoins(REWARDS.digForFinds.coins, 'dig');
    say(
      'Treasure! ' +
        pet.data.name +
        ' dug up ' +
        DIG_FINDS[i][0] +
        '. It’s on the shelf at home (' +
        savedGame.finds.length +
        ' of 8).',
    );
    saveGame();
    holdPose(pet, 'sit', 0, camera3d.position);
    for (let t = 0; t < 3; t += clock.frameSeconds) {
      o.position.copy(mouthAt(pet));
      o.rotation.set(0, pet.yaw, 0);
      yield seconds(0);
    }
    scene.remove(o);
    activityProps.found = null;
  } else {
    earnCoins(REWARDS.digForFindsConsolation.coins, 'dig');
    emitParticles('star', pet.headPos(), 3);
    say(
      pet.model.cat
        ? pet.data.name + ' found ' + coinText(2) + ', then politely covered the hole.'
        : pet.data.name + ' found ' + coinText(2) + ' and a very interesting smell.',
    );
    yield seconds(2);
  }
}
