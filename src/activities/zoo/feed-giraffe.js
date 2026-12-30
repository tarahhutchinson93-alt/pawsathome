/** Climb the platform and find out which snack a giraffe likes. */
import { celebrate, leapDown, leapOnto, overTime, shuffled, walkAllTheWay } from '../activity-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { pick } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { group, sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { PLATFORM, giraffeMouth } from '../../outings/zoo/exhibits/giraffe.js';
import { stampPassport } from '../../outings/zoo/passport.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { zoo } from '../../state/zoo.js';

const ROUNDS = 3;
const SNACKS = [
  { name: 'Leafy branch', color: '#7fae52', hint: 'She keeps glancing up at the treetops.' },
  { name: 'Banana', color: '#f6d04a', hint: 'She is staring at something yellow.' },
  { name: 'Carrot', color: '#f0883c', hint: 'She can smell something crunchy and orange.' },
  { name: 'Apple', color: '#e0564c', hint: 'She is thinking of something round and red.' },
];

const snackModel = ({ color, name }) =>
  name === 'Leafy branch'
    ? group(
        ...[0, 1, 2, 3, 4].map((i) =>
          sphere(0.07, fabric(color), (i - 2) * 0.06, (i % 2) * 0.05, 0, 1.3, 0.5, 0.8, 8),
        ),
      )
    : group(sphere(0.07, matte(color), 0, 0, 0, name === 'Apple' ? 1 : 1.9, 0.9, 0.9, 12));

export function* feedGiraffe(pet) {
  const exhibit = zoo.exhibits.giraffe;
  let snack = null;
  let right = 0;
  frameActivity(pet, () => [PLATFORM.x, 1.45, -3.6, 3.8, 5.4, 0.12, 0.5]);
  setStatus(pet, 'visiting the giraffes');
  try {
    yield* walkAllTheWay(pet, PLATFORM.x - 1.2, PLATFORM.z + 0.85);
    yield* leapOnto(pet, PLATFORM.x - 0.32, PLATFORM.height, PLATFORM.z);
    holdPose(pet, 'sit', Math.PI, giraffeMouth(exhibit));
    exhibit.isFeeding = true;
    yield seconds(1.6);
    for (let round = 0; round < ROUNDS; round++) {
      const wanted = pick(SNACKS);
      const options = shuffled(SNACKS);
      const choice =
        options[
          yield* pickOne(
            `${wanted.hint} What shall ${pet.data.name} offer?`,
            options.map((option) => option.name),
          )
        ];
      snack = snackModel(choice);
      scene.add(snack);
      holdPose(pet, 'beg', Math.PI, giraffeMouth(exhibit));
      const from = pet.headPos();
      yield* overTime(0.9, (progress) => snack.position.lerpVectors(from, giraffeMouth(exhibit), progress));
      sound.crunch();
      scene.remove(snack);
      snack = null;
      if (choice === wanted) {
        right++;
        emitParticles('heart', giraffeMouth(exhibit), 4);
        holdPose(pet, 'sit', Math.PI, giraffeMouth(exhibit));
        pet.delight = 0.7;
        say(
          pick([
            'Exactly right. Munch, munch.',
            `One very long purple tongue, right across ${pet.data.name}’s ears.`,
          ]),
        );
      } else {
        holdPose(pet, 'sit', Math.PI, giraffeMouth(exhibit));
        say(`She ate it politely, but she was hoping for the ${wanted.name.toLowerCase()}.`);
      }
      yield seconds(2);
    }
    exhibit.isFeeding = false;
    earnCoins(REWARDS.feedGiraffe.coins + right, 'zgiraffe', REWARDS.feedGiraffe.cooldownSeconds);
    yield* leapDown(pet, PLATFORM.x, PLATFORM.z + 1.1);
    yield* celebrate(pet, 8 + right * 2);
    stampPassport('giraffe');
    yield seconds(1.5);
  } finally {
    exhibit.isFeeding = false;
    if (snack) scene.remove(snack);
  }
}
