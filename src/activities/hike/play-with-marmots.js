import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { animalSpeak } from '../../creatures/animal-behavior.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* playWithMarmots(pet) {
  const O = OUTINGS.hike;
  const m = O.crit.find((c) => c.k === 'marm');
  m.own = 1;
  m.on = false;
  let ok = 0;
  setStatus(pet, 'playing marmot peekaboo');
  try {
    for (let r = 0; r < 4; r++) {
      walkTo(pet, 0.5, -1.4, true);
      yield untilStill(pet);
      holdPose(pet, pet.model.cat ? 'crouch' : 'bow', Math.PI, vec3(0.5, 0.2, -3));
      const seq = [];
      const n = 2 + Math.min(3, r + (savedGame.cnt.marm > 6 ? 1 : 0));
      let last = -1;
      for (let i = 0; i < n; i++) {
        let a;
        do {
          a = (Math.random() * 3) | 0;
        } while (a === last);
        last = a;
        seq.push(a);
      }
      for (const a of seq) {
        const [x, z] = O.bur[a];
        m.o.position.set(x, -0.42, z + 0.06);
        m.on = true;
        pet.look = vec3(x, 0.3, z);
        sound.tone(900 + a * 180, 1000 + a * 180, 0.08, 'triangle', 0.12);
        yield Math.max(0.38, 0.72 - r * 0.08);
        m.on = false;
        yield seconds(0.26);
      }
      const nx = pickOne('The marmot popped up ' + n + ' times. Where was it last?', [
        'Left',
        'Middle',
        'Right',
      ]);
      const ch = yield* nx;
      const [x] = O.bur[ch];
      walkTo(pet, x, -2.25, true);
      yield untilStill(pet);
      holdPose(pet, 'dig', Math.PI);
      yield seconds(0.8);
      const a = seq[seq.length - 1];
      m.o.position.set(O.bur[a][0], -0.42, O.bur[a][1] + 0.06);
      m.on = true;
      animalSpeak('marm', m);
      if (ch === a) {
        ok++;
        emitParticles('star', vec3(x, 0.6, -2.9), 4);
        sound.coin();
        pet.delight = 0.8;
        say('Found you! ' + ok + ' for ' + pet.data.name + '.');
      } else {
        pet.headTiltTimer = 1.2;
        pet.headTiltAngle = 0.35;
        say('Whistle! Wrong burrow. The marmot looks very pleased.');
      }
      yield seconds(1.6);
      m.on = false;
      yield seconds(0.4);
    }
    earnCoins(Math.max(1, ok * 2), 'marm', REWARDS.playWithMarmots.cooldownSeconds);
    holdPose(pet, 'sit', 0, camera3d.position);
    changeNeed(pet, 'joy', 6 + ok * 3);
    say(
      ok === 4
        ? 'Four out of four. The marmot would like a rematch.'
        : pet.data.name + ' found the marmot ' + ok + ' of 4 times.',
    );
    yield seconds(2);
  } finally {
    m.own = 0;
    m.t = 3;
    m.on = false;
  }
}
