import { TREAT_NAMES, treatMaterials } from './chores.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { lerp, pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { animalSpeak } from '../../creatures/animal-behavior.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { seniorLevel } from '../../pets/growth/life-stages.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* breakfast: hear the orders once, then remember them */
function* feedAnimals(pet) {
  const O = OUTINGS.farm;
  const at = {
    cow: [-0.2, -2.3],
    hen: [1.6, -1.3],
    pig: [-2.75, 0.45],
    sheep: [-3.9, -2.4],
  };
  const N = {
    cow: 'cow',
    hen: 'hens',
    pig: 'pigs',
    sheep: 'sheep',
  };
  const T = ['hay', 'corn', 'apples', 'carrots'].sort(() => Math.random() - 0.5);
  const A = ['cow', 'hen', 'pig', 'sheep'];
  const lv = savedGame.cnt.feed | 0;
  let ok = 0;
  let it = null;
  setStatus(pet, 'serving breakfast');
  const drop = () => {
    if (it) {
      if (it.parent) {
        it.parent.remove(it);
      }
      it.traverse((o) => o.geometry && o.geometry.dispose());
      it = null;
    }
  };
  try {
    walkTo(pet, 2.5, -0.5, true);
    yield untilStill(pet);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    for (const [i, k] of A.entries()) {
      say('The ' + N[k] + ' would like ' + TREAT_NAMES[T[i]].toLowerCase() + ' today.');
      sound.tone(620 + i * 90, 700 + i * 90, 0.1, 'triangle', 0.08);
      yield Math.max(1.3, 2.3 - lv * 0.15);
    }
    say('Got all that? Off we go.');
    yield seconds(1.1);
    const Q = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    for (const [r, i] of Q.entries()) {
      const k = A[i];
      const c = O.crit.find((q) => q.k === k);
      if (r) {
        walkTo(pet, 1.4, -0.4, true);
        yield untilStill(pet);
      }
      holdPose(
        pet,
        'sniff',
        angleTo(pet, {
          x: 3.5,
          z: -1.6,
        }),
      );
      const ch = yield* pickOne(
        'What did the ' + N[k] + ' ask for?',
        T.map((t) => TREAT_NAMES[t]),
      );
      it = treatMaterials[T[ch]]();
      it.position.set(0, -pet.model.hs * 0.42, pet.model.hs * 1.5);
      pet.bones.head.add(it);
      sound.pop();
      walkTo(pet, ...at[k], !seniorLevel(pet.data));
      yield untilStill(pet);
      holdPose(pet, pet.model.cat ? 'sit' : 'snoop', angleTo(pet, c.o.position), c.o.position);
      yield seconds(0.5);
      const w = pet.headPos();
      drop();
      it = treatMaterials[T[ch]]();
      it.position.set(lerp(w.x, c.o.position.x, 0.35), 0.06, lerp(w.z, c.o.position.z, 0.35));
      scene.add(it);
      c.own = c.k === 'cow' ? 0 : 1;
      c.lk = clock.now + 3;
      try {
        if (ch === i) {
          ok++;
          animalSpeak(k, c, 2);
          yield seconds(0.5);
          emitParticles('heart', c.o.position.clone().add(vec3(0, k === 'cow' ? 1.3 : 0.6, 0.2)), 4);
          sound.coin();
          pet.delight = 0.7;
          say(
            pick([
              'Exactly right! Munch munch.',
              'That’s the one. Happy ' + N[k] + '!',
              'Good memory. Breakfast is served.',
            ]),
          );
        } else {
          pet.headTiltTimer = 1.2;
          pet.headTiltAngle = 0.35;
          say(
            'Hmm. The ' +
              N[k] +
              ' wanted ' +
              TREAT_NAMES[T[i]].toLowerCase() +
              ', but they’re too polite to say so.',
          );
        }
        yield seconds(1.7);
      } finally {
        c.own = 0;
        c.t = 1;
      }
      drop();
    }
    earnCoins(2 + ok * 2, 'feed', REWARDS.feedAnimals.cooldownSeconds);
    walkTo(pet, 1.2, 0.6);
    yield untilStill(pet);
    holdPose(pet, 'sit', 0, camera3d.position);
    changeNeed(pet, 'joy', 8 + ok * 2);
    pet.wag = 0.9;
    say(
      ok === 4
        ? 'Four perfect breakfasts, all from memory!'
        : ok + ' of 4 orders right, and nobody went hungry.',
    );
    yield seconds(2);
  } finally {
    drop();
    session.gameButtons = null;
    drawTray();
  }
}
