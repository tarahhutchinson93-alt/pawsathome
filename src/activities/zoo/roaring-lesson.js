/** The lion roars small, medium or enormous. Match it. */
import { besideTheView, celebrate, walkAllTheWay } from '../activity-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { ZOO_X } from '../../config/zoo.js';
import { pick, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { animalSpeak } from '../../creatures/animal-behavior.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { stampPassport } from '../../outings/zoo/passport.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { zoo } from '../../state/zoo.js';

const ROUNDS = 4;
const QUIET_BELOW = 0.5;
const HUGE_ABOVE = 0.9;
const ROAR_VOLUME = { least: 0.35, perSize: 0.75 };
const ROARS = [
  { name: 'A little one', size: 0.35, notes: 1, text: 'The lion says: “mrrp”.' },
  { name: 'A medium one', size: 0.65, notes: 3, text: 'The lion gives a proper grumble.' },
  { name: 'An ENORMOUS one', size: 1, notes: 6, text: 'The lion ROARS. A balloon pops somewhere.' },
];

export function* roaringLesson(pet) {
  const exhibit = zoo.exhibits.lion;
  let matched = 0;
  let previous = null;
  frameActivity(pet, () => [ZOO_X.lion, 1, -4, 4.6, 6, 0.2, 0]);
  setStatus(pet, 'learning to roar');
  try {
    yield* walkAllTheWay(pet, ZOO_X.lion - 0.1 + besideTheView(pet), -2.1);
    holdPose(pet, 'sit', Math.PI, exhibit.lion.o.position);
    say(`Lesson one. Listen to the lion, then choose how loud ${pet.data.name} should be.`);
    yield seconds(2);
    for (let round = 0; round < ROUNDS; round++) {
      const roar = pick(ROARS.filter((option) => option !== previous));
      previous = roar;
      exhibit.jawGoal = roar.size;
      exhibit.liftGoal = roar.size;
      animalSpeak('lion', exhibit.lion, 1, ROAR_VOLUME.least + roar.size * ROAR_VOLUME.perSize);
      for (let note = 0; note < roar.notes; note++) {
        emitParticles('note', exhibit.lion.o.position.clone().setY(1.6), 1, { z: 0.12 + roar.size * 0.16 });
        yield seconds(0.18);
      }
      yield seconds(0.5);
      exhibit.jawGoal = exhibit.liftGoal = 0;
      const answer =
        ROARS[
          yield* pickOne(
            roar.text,
            ROARS.map((option) => option.name),
          )
        ];
      holdPose(pet, answer.size > HUGE_ABOVE ? 'beg' : 'stand', Math.PI, exhibit.lion.o.position);
      pet.open(answer.size * 0.5);
      if (answer.size < QUIET_BELOW) sound.trill(1.3);
      else sound.voice(pet);
      if (answer.size > HUGE_ABOVE) {
        pet.hop(0.2);
        yield seconds(0.35);
        sound.voice(pet);
      }
      emitParticles('note', pet.headPos(), answer.notes, { z: 0.1 + answer.size * 0.1 });
      yield seconds(1);
      const isMatch = answer === roar;
      if (isMatch) matched++;
      exhibit.liftGoal = isMatch ? 0.3 : 0;
      say(
        isMatch
          ? pick([
              'The lion nods slowly.',
              'A perfect match. The lion is impressed.',
              'Very lion. Much roar.',
            ])
          : pick(['The lion raises one eyebrow.', 'Hmm. Close. Try listening with both ears.']),
      );
      holdPose(pet, 'sit', Math.PI, exhibit.lion.o.position);
      yield randomBetween(2, 1.6);
      exhibit.liftGoal = 0;
    }
    earnCoins(REWARDS.roaringLesson.coins + matched, 'zlion', REWARDS.roaringLesson.cooldownSeconds);
    if (matched === ROUNDS) say(`${pet.data.name} is now an honorary lion.`);
    yield* celebrate(pet, 8 + matched * 2);
    stampPassport('lion');
    yield seconds(1.5);
  } finally {
    exhibit.jawGoal = exhibit.liftGoal = 0;
  }
}
