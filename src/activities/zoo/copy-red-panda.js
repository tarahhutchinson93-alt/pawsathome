/** The red panda strikes a pose, and your pet copies it. */
import { besideTheView, celebrate, shuffled, walkAllTheWay } from '../activity-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { ZOO_X } from '../../config/zoo.js';
import { pick } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera } from '../../outings/beach.js';
import { PANDA_POSE_KEYS } from '../../outings/zoo/exhibits/red-panda.js';
import { stampPassport } from '../../outings/zoo/passport.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { zoo } from '../../state/zoo.js';

const ROUNDS = 4;
const LABELS = { tall: 'Stand up tall', roll: 'Roll over', bow: 'Big stretch' };

function strikePose(pet, key) {
  pet.sideRollAngle = null;
  if (key === 'tall') holdPose(pet, 'beg', angleTowardCamera(pet));
  if (key === 'bow') holdPose(pet, 'bow', angleTowardCamera(pet) + 0.6);
  if (key === 'roll') {
    holdPose(pet, 'lie', angleTowardCamera(pet) + 1);
    pet.sideRollAngle = 2.7;
  }
}

export function* copyRedPanda(pet) {
  const exhibit = zoo.exhibits.redPanda;
  let copied = 0;
  let shown = null;
  frameActivity(pet, () => [ZOO_X.redPanda - 0.8, 0.75, -3.2, 4, 4.8, 0.24, 0]);
  setStatus(pet, 'copying a red panda');
  try {
    yield* walkAllTheWay(pet, ZOO_X.redPanda - 0.5 - besideTheView(pet), -2);
    holdPose(pet, 'sit', Math.PI, exhibit.model.o.position);
    say('Watch the red panda on the log, then do the same.');
    yield seconds(1.8);
    for (let round = 0; round < ROUNDS; round++) {
      shown = pick(PANDA_POSE_KEYS.filter((key) => key !== shown));
      exhibit.poseKey = shown;
      sound.tone(700, 980, 0.12, 'sine', 0.1);
      yield seconds(1.3);
      if (round > 1) exhibit.poseKey = 'rest';
      const keys = shuffled(PANDA_POSE_KEYS);
      const answer =
        keys[
          yield* pickOne(
            round > 1 ? 'What was that one? Quick!' : 'What is the red panda doing?',
            keys.map((key) => LABELS[key]),
          )
        ];
      exhibit.poseKey = shown;
      strikePose(pet, answer);
      yield seconds(1.7);
      if (answer === shown) {
        copied++;
        emitParticles('star', pet.headPos(), 4);
        sound.coin();
        say(pick(['Twins!', 'Like looking in a slightly fluffier mirror.', 'Spot on.']));
      } else say('A lovely pose. Not that one, but lovely.');
      yield seconds(1.3);
      exhibit.poseKey = 'rest';
      pet.sideRollAngle = null;
      holdPose(pet, 'sit', Math.PI, exhibit.model.o.position);
      yield seconds(0.9);
    }
    earnCoins(REWARDS.copyRedPanda.coins + copied, 'zpanda', REWARDS.copyRedPanda.cooldownSeconds);
    yield* celebrate(pet, 7 + copied * 2);
    stampPassport('redPanda');
    yield seconds(1.5);
  } finally {
    exhibit.poseKey = 'rest';
    pet.sideRollAngle = null;
  }
}
