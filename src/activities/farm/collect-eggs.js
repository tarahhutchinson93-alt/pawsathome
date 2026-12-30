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
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { drive } from '../../pets/personality/breed-drives.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* collectEggs(pet) {
  const O = OUTINGS.farm;
  const N = O.nest;
  const D = drive(pet.data);
  let ok = 0;
  setStatus(pet, 'looking for eggs');
  try {
    for (let r = 0; r < 3; r++) {
      const a = (Math.random() * 3) | 0;
      walkTo(pet, 0.9, 0.4, false, pet.model.cat ? null : 'sniff');
      yield untilStill(pet);
      for (let i = 0; i < 3; i++) {
        const n = N[(i + r) % 3];
        const t = (i + r) % 3 === a;
        holdPose(pet, 'sniff', angleTo(pet, n), vec3(n.x, 0.1, n.z));
        yield t ? 1.15 : 0.6;
        if (t && (D.nose > 0.5 || r < 1)) {
          pet.tw = 0.3;
          pet.wag = 0.95;
          yield seconds(0.25);
        } else {
          pet.wag = 0.2;
        }
      }
      holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
      const ch = yield* pickOne(
        'Which nest is the warm one? ' + pet.data.name + ' sniffed one a little longer.',
        ['Left', 'Middle', 'Right'],
      );
      const n = N[ch];
      walkTo(pet, n.x, n.z + 0.62, false);
      yield untilStill(pet);
      holdPose(pet, 'sniff', Math.PI);
      yield seconds(0.7);
      N[a].e.visible = true;
      if (ch === a) {
        ok++;
        emitParticles('star', vec3(n.x, 0.4, n.z), 4);
        sound.coin();
        animalSpeak(
          'hen',
          O.crit.find((c) => c.k === 'hen'),
          3,
        );
        say(
          D.fetch > 0.5
            ? 'Three eggs, carried in the softest mouth on the farm.'
            : 'Three warm eggs! Well sniffed.',
        );
      } else {
        pet.headTiltTimer = 1;
        pet.headTiltAngle = 0.35;
        say('Only straw. The eggs were over there.');
      }
      yield seconds(1.7);
      N[a].e.visible = false;
    }
    earnCoins(Math.max(1, ok * 3), 'eggs', REWARDS.collectEggs.cooldownSeconds);
    holdPose(pet, 'sit', 0, camera3d.position);
    pet.delight = 0.8;
    changeNeed(pet, 'joy', 7 + ok * 3);
    say(ok + ' of 3 nests found. Breakfast is saved.');
    yield seconds(2);
  } finally {
    N.forEach((n) => (n.e.visible = false));
  }
}
