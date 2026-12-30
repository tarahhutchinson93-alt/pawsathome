/** Toffee the barista, and decorating your own pupcake. */
import { celebrate, clearTheView, overTime, walkAllTheWay } from '../activity-kit.js';
import { clearAway, eatFrom, menuFor, ringBell, serve } from './cafe-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { hashString } from '../../audio/recorded-voices.js';
import { sound } from '../../audio/sound-effects.js';
import { BARISTA_CHAT, CAFE_MENU, PUPCAKE_CHOICES } from '../../config/cafe.js';
import { REWARDS } from '../../config/rewards.js';
import { pick, vec3 } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { BARISTA_SPOT, decoratedPupcake } from '../../outings/cafe/cozy-models.js';
import { COUNTER } from '../../outings/cafe/furnishings.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { noseReach } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose } from '../../scripting/script-runner.js';
import { cafe } from '../../state/cafe.js';
import { clock } from '../../state/clock.js';

const CHEER_SECONDS = 3;
/** The floor in front of the counter, where dishes land. */
const FLOOR_Z = COUNTER.z + 1.65;
const STAGE_RADIUS = 1.4;
const EATING = { reach: 0.92, gap: 0.11, settle: 0.3 };

/** Up to a dish on the floor, near enough to eat from it. */
function* stepUpTo(pet, { x, z }) {
  yield* walkAllTheWay(pet, x + noseReach(pet) + EATING.gap, z);
  pet.nudge(x + noseReach(pet) * EATING.reach + EATING.gap, z, EATING.settle);
}

/** Toffee is pleased, and shows it. */
function cheerFromBarista() {
  cafe.baristaCheersUntil = clock.now + CHEER_SECONDS;
  cafe.barista.delight = 1;
  emitParticles('heart', cafe.barista.headPos(), 3);
}

const today = () => new Date().toDateString();

/** The first visit of the day comes with something on the house. After that, there is always time to chat. */
export function* sayHelloToBarista(pet) {
  let dish = null;
  const { x } = BARISTA_SPOT;
  try {
    frameActivity(pet, () => [x, 0.85, COUNTER.z + 0.5, 3.4, 4.2, 0.2, 0]);
    setStatus(pet, 'saying hello to Toffee');
    clearTheView(x, FLOOR_Z, STAGE_RADIUS, [pet]);
    yield* walkAllTheWay(pet, x + 0.75, COUNTER.z + 1.15);
    const toffee = cafe.barista.headPos();
    holdPose(pet, 'sit', Math.PI, toffee);
    yield seconds(0.7);
    sound.voice(cafe.barista);
    cheerFromBarista();
    pet.delight = 0.8;
    yield seconds(0.9);
    if (savedGame.gm.toffee === today()) {
      say(pick(BARISTA_CHAT).replaceAll('{pet}', pet.data.name));
      yield seconds(3);
      yield* celebrate(pet, 6);
      return;
    }
    savedGame.gm.toffee = today();
    const treat = pick(menuFor(pet));
    say(`“${pet.data.name}! I made too much ${treat.name.toLowerCase()}. On the house.”`);
    ringBell();
    dish = serve(treat, x, SHOWCASE.z, COUNTER.top);
    yield seconds(1.6);
    const from = dish.position.clone();
    const to = vec3(x, 0.03, FLOOR_Z);
    yield* overTime(1, (progress) => {
      dish.position.lerpVectors(from, to, progress);
      dish.position.y += Math.sin(progress * Math.PI) * 0.3;
    });
    yield* stepUpTo(pet, to);
    yield* eatFrom(pet, dish, treat);
    saveGame();
    yield* celebrate(pet, 14);
  } finally {
    if (dish) clearAway(dish);
  }
}

const SHOWCASE = { x: COUNTER.x - 0.35, z: COUNTER.z + 0.14, scale: 2.5, turn: 0.7 };
const PUPCAKE = CAFE_MENU.find((item) => item.key === 'pupcake');
const STEPS = [
  ['icing', 'First, the icing!'],
  ['topping', 'What goes on top?'],
  ['finish', 'And the finishing touch?'],
];

/** Every pet has one color of icing it cannot resist, always the same one. */
function favoriteIcing(pet) {
  const { icing } = PUPCAKE_CHOICES;
  return icing[hashString({ ...pet.data, id: `${pet.data.id}icing` }) % icing.length][1];
}

export function* decoratePupcake(pet) {
  const design = {};
  let cake = null;
  const show = () => {
    const next = decoratedPupcake(design);
    if (cake) {
      next.position.copy(cake.position);
      next.rotation.copy(cake.rotation);
      clearAway(cake);
    } else next.position.set(SHOWCASE.x, COUNTER.top, SHOWCASE.z);
    next.scale.setScalar(SHOWCASE.scale);
    scene.add(next);
    cake = next;
  };
  try {
    frameActivity(pet, () => [SHOWCASE.x + 0.15, 1.05, COUNTER.z + 0.3, 2.1, 3, 0.2, 0]);
    setStatus(pet, 'decorating a pupcake');
    yield* walkAllTheWay(pet, SHOWCASE.x + 0.95, COUNTER.z + 1.1);
    clearTheView(SHOWCASE.x, FLOOR_Z, STAGE_RADIUS, [pet]);
    show();
    ringBell();
    for (const [part, question] of STEPS) {
      holdPose(pet, 'reach', Math.PI, cake.position);
      const options = PUPCAKE_CHOICES[part];
      const choice = yield* pickOne(
        question,
        options.map(([label]) => label),
      );
      [, design[part]] = options[choice];
      show();
      sound.pop();
      emitParticles('star', cake.position.clone().setY(COUNTER.top + 0.4), 3, { z: 0.1 });
      yield seconds(0.8);
    }
    cheerFromBarista();
    say('Toffee would like to hang this in a museum.');
    yield* overTime(2.4, (progress) => (cake.rotation.y = progress * HALF_PI * SHOWCASE.turn * 4));
    const to = vec3(SHOWCASE.x, 0.03, FLOOR_Z);
    const from = cake.position.clone();
    yield* overTime(0.9, (progress) => {
      cake.position.lerpVectors(from, to, progress);
      cake.position.y += Math.sin(progress * Math.PI) * 0.3;
      cake.scale.setScalar(SHOWCASE.scale + (1.5 - SHOWCASE.scale) * progress);
    });
    frameActivity(pet, () => [SHOWCASE.x + 0.4, 0.4, COUNTER.z + 1.5, 2.8, 3.4, 0.24, 0]);
    yield* stepUpTo(pet, to);
    yield* eatFrom(pet, cake, PUPCAKE);
    const isFavorite = design.icing === favoriteIcing(pet);
    if (isFavorite) {
      sound.yay();
      emitParticles('heart', pet.headPos(), 6);
      writeDiary(`We found out which icing ${pet.data.name} loves best.`);
    }
    say(
      isFavorite
        ? `That icing! ${pet.data.name} is in love. Remember that one.`
        : pick([
            `${pet.data.name} wore some of it, and ate the rest.`,
            `Delicious. ${pet.data.name} wonders how the other colors taste.`,
          ]),
    );
    const bonus = isFavorite ? 2 : 0;
    earnCoins(REWARDS.decoratePupcake.coins + bonus, 'cdecor', REWARDS.decoratePupcake.cooldownSeconds);
    yield* celebrate(pet, isFavorite ? 18 : 12);
  } finally {
    if (cake) clearAway(cake);
  }
}
