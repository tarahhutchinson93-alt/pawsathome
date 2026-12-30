import { coinText } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { HALF_PI, chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { group, sphere } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { TIDE_POOL_CREATURES, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export /* tide pool: catch, look, let go */
function* exploreTidePool(pet) {
  const Px = 7.85;
  const Pz = -1.75;
  const T0 = (savedGame.td = Array.isArray(savedGame.td) ? savedGame.td : []);
  const f = group(
    sphere(0.05, matte('#f08a4a'), 0, 0, 0, 0.7, 0.55, 1.7, 10),
    sphere(0.03, matte('#f08a4a'), 0, 0, -0.09, 0.3, 1, 1, 8),
  );
  f.visible = false;
  scene.add(f);
  let got = 0;
  let tap = 0;
  const nw = [];
  try {
    frameActivity(pet, () => [Px, 0.2, Pz + 0.35, 2.3, 3.2, 0.62, 0.95]);
    walkTo(pet, 7.85, -0.85, false, pet.model.cat ? 'crouch' : 'sniff');
    yield untilStill(pet);
    holdPose(pet, pet.model.cat ? 'crouch' : 'snoop', Math.PI, vec3(Px, 0.1, Pz));
    setStatus(pet, 'peering into the tide pool');
    say('Something’s moving. Tap Paw! when it swims under ' + pet.data.name + '’s nose.');
    showGameButtons([
      [
        'Paw!',
        () => {
          tap = 1;
        },
      ],
    ]);
    yield seconds(1);
    for (let r = 0; r < 5; r++) {
      const s = chance(0.5) ? -1 : 1;
      const V0 = randomBetween(0.75, 0.45) + r * 0.09;
      f.visible = true;
      let ok = null;
      tap = 0;
      holdPose(pet, pet.model.cat ? 'crouch' : 'snoop', Math.PI, f.position);
      pet.wiggleTimer = 0.3;
      for (let x = -0.52; x < 0.54 && ok == null; x += V0 * clock.frameSeconds) {
        f.position.set(Px + x * s, 0.15, Pz + 0.2 + Math.sin(x * 9 + r) * 0.07);
        f.rotation.y = s > 0 ? HALF_PI : -HALF_PI;
        if (tap) {
          ok = Math.abs(x) < 0.15;
          tap = 0;
        }
        yield seconds(0);
      }
      holdPose(pet, 'five', Math.PI, vec3(Px, 0.1, Pz));
      sound.splash();
      emitParticles('drop', vec3(Px, 0.2, Pz + 0.2), 6, {
        z: 0.08,
        g: 3.4,
        vy: 1.3,
      });
      if (ok) {
        got++;
        const left = TIDE_POOL_CREATURES.map((_, i) => i).filter((i) => !T0.includes(i));
        const i = left.length && chance(0.75) ? pick(left) : (Math.random() * TIDE_POOL_CREATURES.length) | 0;
        const isN = !T0.includes(i);
        if (isN) {
          T0.push(i);
          nw.push(i);
        }
        sound.coin();
        emitParticles('star', vec3(Px, 0.4, Pz), 4);
        say(
          (isN ? 'New find! ' : '') +
            TIDE_POOL_CREATURES[i] +
            '. ' +
            pet.data.name +
            ' looks, sniffs and lets it go.',
        );
      } else {
        say(ok === false ? 'Missed! It zipped the other way.' : 'Too slow. Gone under a rock.');
      }
      f.visible = false;
      yield seconds(1.5);
      holdPose(pet, pet.model.cat ? 'crouch' : 'snoop', Math.PI);
      yield randomBetween(0.9, 0.3);
    }
    hideGameButtons();
    const pay = 1 + got + nw.length;
    earnCoins(pay, 'tide', REWARDS.exploreTidePool.cooldownSeconds);
    holdPose(pet, 'sit', 0, camera3d.position);
    pet.delight = 0.7;
    pet.shake2 = 0.4;
    changeNeed(pet, 'joy', 7 + got);
    if (T0.length === TIDE_POOL_CREATURES.length && nw.length) {
      sound.yay();
      writeDiary(pet.data.name + ' has met every creature in the tide pool.');
    }
    say(
      got +
        ' of 5 found. You’ve met ' +
        T0.length +
        ' of ' +
        TIDE_POOL_CREATURES.length +
        ' tide pool creatures. ' +
        coinText(pay) +
        ' earned.',
    );
    saveGame();
    yield seconds(2.6);
  } finally {
    hideGameButtons();
    scene.remove(f);
  }
}
