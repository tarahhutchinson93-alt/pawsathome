/** Choose from the menu, hear the bell, and enjoy it at a table. */
import { celebrate, overTime, shuffled, walkAllTheWay } from '../activity-kit.js';
import { besideTheDish, clearAway, eatFrom, menuFor, ringBell, serve, usualOrderOf } from './cafe-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { COUNTER, SEAT_OFFSET, TABLES } from '../../outings/cafe/furnishings.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

const CHOICES = 5;

/** The usual is always on offer, among a few others that change each visit. */
function todaysChoices(pet) {
  const usual = usualOrderOf(pet);
  const others = shuffled(menuFor(pet).filter((item) => item !== usual)).slice(0, CHOICES - 1);
  return shuffled([usual, ...others]);
}

export function* orderSomething(pet) {
  let dish = null;
  const table = TABLES[pet.pos.x < 0 ? 0 : 1];
  const side = table.x < 0 ? -1 : 1;
  setStatus(pet, 'reading the menu');
  try {
    yield* walkAllTheWay(pet, COUNTER.x + 0.5, COUNTER.z + 1.15);
    holdPose(pet, 'reach', Math.PI, vec3(COUNTER.x + 0.5, 1.4, COUNTER.z));
    const choices = todaysChoices(pet);
    const item =
      choices[
        yield* pickOne(
          `What will ${pet.data.name} have?`,
          choices.map((choice) => choice.name),
        )
      ];
    holdPose(pet, 'sit', Math.PI, vec3(COUNTER.x, 1.2, COUNTER.z));
    yield seconds(1);
    ringBell();
    dish = serve(item, COUNTER.x + 0.5, COUNTER.z + 0.12, COUNTER.top);
    emitParticles('star', dish.position, 3);
    say(`Ding! One ${item.name.toLowerCase()} for ${pet.data.name}.`);
    yield seconds(1.2);
    // the dish glides over to the table while the pet trots after it
    const seatX = table.x + side * SEAT_OFFSET;
    const seatZ = table.z + 0.12;
    const from = dish.position.clone();
    const to = vec3(seatX, 0.05, seatZ);
    setStatus(pet, 'following lunch');
    const [standX, standZ] = besideTheDish(pet, seatX, seatZ, side);
    walkTo(pet, ...freeCell(standX, standZ + 0.05), true);
    yield* overTime(1.6, (progress) => {
      dish.position.lerpVectors(from, to, progress);
      dish.position.y += Math.sin(progress * Math.PI) * 0.35;
    });
    yield untilStill(pet);
    frameActivity(pet, () => [table.x + side * 0.6, 0.45, table.z, 3, 3.8, 0.24, 0]);
    setStatus(pet, `enjoying a ${item.name.toLowerCase()}`);
    yield* eatFrom(pet, dish, item);
    const isUsual = usualOrderOf(pet) === item;
    if (isUsual) {
      emitParticles('heart', pet.headPos(), 5);
      sound.yay();
      say(`${pet.data.name} licked the plate, then the table. This is the new usual!`);
      if (!pet.data.usual) writeDiary(`${pet.data.name}’s café favorite is the ${item.name.toLowerCase()}.`);
      pet.data.usual = item.key;
    } else {
      say(
        pick([
          `A little on the nose, a lot in the tummy. ${pet.data.name} approves.`,
          `${pet.data.name} would like to thank the chef.`,
          'Not a crumb left.',
        ]),
      );
    }
    yield* celebrate(pet, isUsual ? 18 : 11);
    yield seconds(1);
  } finally {
    if (dish) clearAway(dish);
  }
}
