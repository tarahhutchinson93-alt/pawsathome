/** Jump through the spray when the trunk goes up. */
import { besideTheView, celebrate, tapInTime, walkAllTheWay } from '../activity-kit.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { ZOO_X } from '../../config/zoo.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { animalSpeak } from '../../creatures/animal-behavior.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { hideGameButtons } from '../../outings/beach.js';
import { TRUNK_CURL, sprayWater } from '../../outings/zoo/exhibits/elephant.js';
import { stampPassport } from '../../outings/zoo/passport.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { zoo } from '../../state/zoo.js';

const SPRAYS = 4;
const BURSTS = 4;
const DROPS_PER_BURST = 7;
const DODGE = { distance: 0.7, seconds: 0.4 };
const REACTION_SECONDS = 1.5;

export function* elephantShower(pet) {
  const exhibit = zoo.exhibits.elephant;
  const isCat = pet.model.cat;
  const spot = { x: ZOO_X.elephant + 0.5 + besideTheView(pet), z: -1.7 };
  let caught = 0;
  frameActivity(pet, () => [ZOO_X.elephant + 0.6, 1, -3.4, 5, 6, 0.24, 0]);
  setStatus(pet, 'waiting for the elephant');
  try {
    yield* walkAllTheWay(pet, spot.x, spot.z);
    exhibit.lookAt = pet.pos;
    holdPose(pet, 'sit', Math.PI, exhibit.mother.o.position);
    say(
      isCat
        ? `When the trunk goes up, tap Dodge! ${pet.data.name} has just finished washing.`
        : 'When the trunk goes up, tap Jump! to leap right through the spray.',
    );
    yield seconds(2.2);
    for (let spray = 0; spray < SPRAYS; spray++) {
      yield randomBetween(1.9, 0.6);
      exhibit.curlGoal = TRUNK_CURL.up;
      sound.tone(220, 320, 0.3, 'triangle', 0.1);
      const isTapped = yield* tapInTime(isCat ? 'Dodge!' : 'Jump!', REACTION_SECONDS);
      const target = pet.pos.clone().add(vec3(0, 0.35, 0));
      if (isTapped) {
        caught++;
        pet.hop(isCat ? 0.35 : 0.55);
        if (isCat) pet.nudge(pet.pos.x + (spray % 2 ? -1 : 1) * DODGE.distance, pet.pos.z, DODGE.seconds);
      }
      for (let burst = 0; burst < BURSTS; burst++) {
        sprayWater(exhibit, target, DROPS_PER_BURST);
        sound.splash();
        yield seconds(0.13);
      }
      exhibit.curlGoal = TRUNK_CURL.rest;
      const isWet = isCat ? !isTapped : true;
      if (isWet) {
        pet.shake = 1.1;
        holdPose(pet, 'stand', Math.PI);
        emitParticles('drop', pet.headPos(), 6, { z: 0.08, g: 4, vy: 1.4 });
        changeNeed(pet, 'clean', 3);
      }
      say(
        isTapped
          ? pick(isCat ? ['Bone dry.', 'Not one whisker.'] : ['Right through the middle!', 'What a leap!'])
          : isCat
            ? `${pet.data.name} is wet, and everybody will be hearing about it.`
            : 'Splosh! Straight in the face.',
      );
      yield seconds(1.5);
      holdPose(pet, 'sit', Math.PI, exhibit.mother.o.position);
    }
    animalSpeak('elephant', exhibit.mother);
    earnCoins(REWARDS.elephantShower.coins + caught, 'zelephant', REWARDS.elephantShower.cooldownSeconds);
    yield* celebrate(pet, 8 + caught * 2);
    stampPassport('elephant');
    yield seconds(1.5);
  } finally {
    exhibit.curlGoal = TRUNK_CURL.rest;
    exhibit.lookAt = null;
    hideGameButtons();
  }
}
