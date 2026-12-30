/** Watch which burrows the meerkats pop out of, then repeat it. */
import { besideTheView, celebrate, walkAllTheWay } from '../activity-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { ZOO_X } from '../../config/zoo.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { BURROWS } from '../../outings/zoo/exhibits/meerkat.js';
import { stampPassport } from '../../outings/zoo/passport.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose } from '../../scripting/script-runner.js';
import { zoo } from '../../state/zoo.js';

const SHORTEST = 3;
const LONGEST = 7;
const LABELS = ['Left', 'Middle', 'Right'];
/** Seconds a meerkat stays up while showing, answering and correcting. */
const POP = { show: 0.62, answer: 0.45, correction: 0.8 };
const NOTES = [392, 494, 587];

export function* meerkatLookout(pet) {
  const exhibit = zoo.exhibits.meerkat;
  const level = savedGame.gm.meerkat | 0;
  const length = Math.min(LONGEST, SHORTEST + level);
  frameActivity(pet, () => [ZOO_X.meerkat - 0.5, 0.45, -3.8, 4.4, 4.8, 0.36, 0]);
  setStatus(pet, 'on lookout duty');
  const pop = function* (which, duration) {
    exhibit.isUp[which] = true;
    sound.tone(NOTES[which], NOTES[which] * 1.2, 0.16, 'triangle', 0.14);
    pet.look = exhibit.lookouts[which].o.position.clone().setY(0.5);
    yield seconds(duration);
    exhibit.isUp[which] = false;
  };
  try {
    exhibit.isPlaying = true;
    exhibit.isUp = [false, false, false];
    yield* walkAllTheWay(pet, ZOO_X.meerkat - 0.9 - besideTheView(pet), -2.4);
    holdPose(pet, pet.model.cat ? 'crouch' : 'sit', Math.PI, null);
    say('Lookout training! Watch where they pop up, then tap the same order.');
    yield seconds(2.4);
    const sequence = Array.from({ length }, () => Math.floor(Math.random() * BURROWS.length));
    for (const which of sequence) {
      yield* pop(which, POP.show);
      yield seconds(0.28);
    }
    let correct = 0;
    for (const [step, which] of sequence.entries()) {
      const answer = yield* pickOne(`Pop number ${step + 1} of ${length}?`, LABELS);
      yield* pop(answer, POP.answer);
      if (answer !== which) {
        say(`Not quite. It was ${LABELS[which].toLowerCase()}. The meerkats giggle.`);
        yield* pop(which, POP.correction);
        break;
      }
      correct++;
      emitParticles('star', exhibit.lookouts[answer].o.position.clone().setY(0.7), 2);
    }
    const isPerfect = correct === length;
    if (isPerfect) {
      savedGame.gm.meerkat = Math.min(LONGEST - SHORTEST, level + 1);
      exhibit.isUp = [true, true, true];
      sound.yay();
      say(`All ${length} right! ${pet.data.name} is promoted to Chief Lookout.`);
      yield seconds(1.6);
    }
    const bonus = isPerfect ? REWARDS.meerkatLookout.perfectBonus : 0;
    earnCoins(Math.max(1, correct) + bonus, 'zmeerkat', REWARDS.meerkatLookout.cooldownSeconds);
    yield* celebrate(pet, 6 + correct * 2);
    stampPassport('meerkat');
    yield seconds(1.5);
  } finally {
    exhibit.isPlaying = false;
  }
}
