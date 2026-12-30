/** One paw up, no wobbling. The flamingos are judging. */
import { celebrate, tapInTime, walkAllTheWay } from '../activity-kit.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { hideGameButtons } from '../../outings/beach.js';
import { FLAMINGO_SPOT } from '../../outings/zoo/exhibits/hot-spring.js';
import { stampPassport } from '../../outings/zoo/passport.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { zoo } from '../../state/zoo.js';

const WOBBLES = 6;
const SLOWEST = 1.7;
const QUICKER_EACH_TIME = 0.13;

export function* flamingoBalance(pet) {
  const exhibit = zoo.exhibits.capybara;
  let steadied = 0;
  frameActivity(pet, () => [FLAMINGO_SPOT.x, 0.6, -3.2, 3.6, 4.6, 0.24, 0.1]);
  setStatus(pet, 'balancing');
  try {
    yield* walkAllTheWay(pet, FLAMINGO_SPOT.x, -2);
    exhibit.flamingosLook = true;
    holdPose(pet, 'sit', Math.PI, exhibit.flock[0].o.position.clone().setY(1));
    say('The flamingos invite you to the one-leg contest. Tap Steady! at every wobble.');
    yield seconds(2.4);
    holdPose(pet, 'five', 0.35, null);
    let isStanding = true;
    for (let wobble = 0; wobble < WOBBLES && isStanding; wobble++) {
      for (let time = 0, calm = randomBetween(1.8, 0.7); time < calm; time += clock.frameSeconds) {
        holdPose(pet, 'five', 0.35, null);
        yield seconds(0);
      }
      sound.tone(330, 250, 0.2, 'triangle', 0.1);
      pet.wiggleTimer = 1.4;
      isStanding = yield* tapInTime('Steady!', SLOWEST - wobble * QUICKER_EACH_TIME);
      pet.wiggleTimer = 0;
      if (isStanding) {
        steadied++;
        sound.pop();
      }
    }
    if (isStanding) {
      sound.yay();
      say(`Six wobbles and still up! The flamingos turn a deeper pink with respect.`);
    } else {
      holdPose(pet, 'lie', 0.6);
      say(
        `Flop. ${steadied} ${steadied === 1 ? 'wobble' : 'wobbles'} steadied. The flamingos look away politely.`,
      );
    }
    yield seconds(1.8);
    earnCoins(1 + Math.ceil(steadied / 2), 'zflamingo', REWARDS.flamingoBalance.cooldownSeconds);
    yield* celebrate(pet, 6 + steadied);
    stampPassport('flamingo');
    yield seconds(1.5);
  } finally {
    exhibit.flamingosLook = false;
    pet.wiggleTimer = 0;
    hideGameButtons();
  }
}
