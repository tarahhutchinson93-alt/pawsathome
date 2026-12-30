/** Taking orders from memory, and drawing in milk foam. */
import * as THREE from 'three';
import { celebrate, shuffled, walkAllTheWay } from '../activity-kit.js';
import { borrowGuest, clearAway, freeGuests, growFriendship, menuFor, ringBell, serve } from './cafe-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { pick, vec3 } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { canvasTexture, scene } from '../../engine/renderer.js';
import { cylinder, group, torus } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { COUNTER } from '../../outings/cafe/furnishings.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { noseReach } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { glossy } from '../../wardrobe/party-items.js';

const MOST_CUSTOMERS = 4;
const HARDEST_LEVEL = 5;
const POINTS_FOR_RIGHT_ORDER = 0.5;
/** Seconds each order is spoken for. It gets shorter as you improve. */
const ORDER_TIME = { longest: 2.5, shortest: 1.5, lessPerLevel: 0.18 };

export function* helpBehindCounter(pet) {
  const customers = freeGuests(pet).slice(0, MOST_CUSTOMERS);
  if (!customers.length) {
    say('No customers just now. Time to practise carrying trays.');
    yield seconds(2);
    return;
  }
  const crew = customers.map(borrowGuest);
  const dishes = [];
  const level = savedGame.gm.cafe | 0;
  let right = 0;
  try {
    frameActivity(pet, () => [0, 0.8, -1.9, 6.4, 6, 0.26, 0]);
    setStatus(pet, 'taking orders');
    customers.forEach((guest, i) =>
      walkTo(guest, ...freeCell((i - (customers.length - 1) / 2) * 1.5, -0.35)),
    );
    yield* walkAllTheWay(pet, COUNTER.x, COUNTER.z + 1.1);
    yield untilStill(...customers);
    const orders = customers.map((guest) => pick(menuFor(guest)));
    say('Listen carefully. No writing it down!');
    yield seconds(1.6);
    for (const [i, guest] of customers.entries()) {
      holdPose(pet, 'sit', angleTo(pet, guest.pos), guest.headPos());
      holdPose(guest, 'sit', angleTo(guest, pet.pos), pet.headPos());
      sound.voice(guest);
      say(`${guest.data.name}: “${orders[i].name}, please.”`);
      yield Math.max(ORDER_TIME.shortest, ORDER_TIME.longest - level * ORDER_TIME.lessPerLevel);
    }
    for (const i of shuffled(customers.keys())) {
      const guest = customers[i];
      holdPose(pet, 'reach', Math.PI, vec3(COUNTER.x, 1.3, COUNTER.z));
      const options = shuffled([
        orders[i],
        ...shuffled(menuFor(guest).filter((item) => item !== orders[i])).slice(0, 2 + (level > 1)),
      ]);
      const choice =
        options[
          yield* pickOne(
            `What did ${guest.data.name} order?`,
            options.map((item) => item.name),
          )
        ];
      ringBell();
      const side = Math.sign(pet.pos.x - guest.pos.x) || 1;
      const dish = serve(choice, guest.pos.x + side * 0.02, guest.pos.z - noseReach(guest) - 0.12, 0);
      dishes.push(dish);
      holdPose(guest, 'eat', Math.PI, null);
      if (choice === orders[i]) {
        right++;
        emitParticles('heart', guest.headPos(), 3);
        growFriendship(pet, guest, POINTS_FOR_RIGHT_ORDER);
        say(
          pick([
            `Exactly right for ${guest.data.name}!`,
            `${guest.data.name} is already halfway through it.`,
          ]),
        );
      } else say(`${guest.data.name} ordered the ${orders[i].name.toLowerCase()}, but eats it anyway.`);
      yield seconds(2);
    }
    const isPerfect = right === customers.length;
    if (isPerfect) {
      savedGame.gm.cafe = Math.min(HARDEST_LEVEL, level + 1);
      sound.yay();
    }
    earnCoins(REWARDS.cafeShift.coins + right * 2, 'cshift', REWARDS.cafeShift.cooldownSeconds);
    say(
      isPerfect
        ? `A perfect shift! ${pet.data.name} is employee of the week.`
        : `${right} of ${customers.length} orders right, and everybody left full.`,
    );
    yield* celebrate(pet, 8 + right * 2);
    saveGame();
    yield seconds(1.2);
  } finally {
    dishes.forEach(clearAway);
    releaseCrew(crew);
  }
}

const FOAM_ART = {
  heart(context) {
    context.moveTo(0, 26);
    context.bezierCurveTo(-46, -4, -26, -40, 0, -16);
    context.bezierCurveTo(26, -40, 46, -4, 0, 26);
  },
  paw(context) {
    context.ellipse(0, 12, 19, 15, 0, 0, 7);
    for (const [x, y] of [
      [-24, -6],
      [-9, -21],
      [9, -21],
      [24, -6],
    ]) {
      context.moveTo(x + 8, y);
      context.arc(x, y, 8, 0, 7);
    }
  },
  fish(context) {
    context.ellipse(-5, 0, 25, 15, 0, 0, 7);
    context.moveTo(14, 0);
    context.lineTo(36, -16);
    context.lineTo(36, 16);
    context.closePath();
  },
  star(context) {
    for (let i = 0; i < 10; i++) {
      const reach = i % 2 ? 14 : 33;
      context.lineTo(Math.sin((i * Math.PI) / 5) * reach, -Math.cos((i * Math.PI) / 5) * reach);
    }
    context.closePath();
  },
  bone(context) {
    context.rect(-20, -7, 40, 14);
    for (const x of [-22, 22])
      for (const y of [-9, 9]) {
        context.moveTo(x + 10, y);
        context.arc(x, y, 10, 0, 7);
      }
  },
};
const FOAM_LABELS = { heart: 'A heart', paw: 'A paw print', fish: 'A fish', star: 'A star', bone: 'A bone' };
const FOAM_CHOICES = 3;
/** The picture appears in this many pours, and then waits a little longer for a guess. */
const POURING = {
  pours: 6,
  firstAmount: 0.18,
  amountEach: 0.15,
  extraSeconds: 8,
  checkEvery: 0.2,
  quickGuess: 4,
  bestReward: 5,
};
const BARELY_VISIBLE = 0.001;

/** The surface of a big cup. `amount` is how much of the pattern has been poured, from 0 to 1. */
const foamTexture = (key, amount) =>
  canvasTexture(192, 192, (context) => {
    context.fillStyle = '#b97b45';
    context.fillRect(0, 0, 192, 192);
    context.fillStyle = '#cf9a62';
    context.beginPath();
    context.arc(96, 96, 78, 0, 7);
    context.fill();
    context.translate(96, 96);
    context.scale(1.75 * amount, 1.75 * amount);
    context.fillStyle = '#fff6e6';
    context.beginPath();
    FOAM_ART[key](context);
    context.fill();
  });

export function* milkFoamArt(pet) {
  const key = pick(Object.keys(FOAM_ART));
  const surface = new THREE.Mesh(new THREE.CircleGeometry(0.37, 40), matte('#fff'));
  surface.rotation.x = -HALF_PI;
  surface.position.y = 0.322;
  const cup = group(
    cylinder(0.42, 0.28, 0.32, glossy('#e8735f', 0.35), 0, 0.16, 0, 40),
    torus(0.14, 0.035, glossy('#e8735f', 0.35), 0.44, 0.17, 0),
    surface,
  );
  const paint = (amount) => {
    surface.material.map?.dispose();
    surface.material = matte('#fff', { map: foamTexture(key, amount) });
  };
  const place = vec3(COUNTER.x, 0, COUNTER.z + 1.35);
  try {
    cup.position.copy(place);
    paint(BARELY_VISIBLE);
    yield* walkAllTheWay(pet, COUNTER.x - 0.9, COUNTER.z + 1.45);
    frameActivity(pet, () => [place.x - 0.25, 0.25, place.z, 2, 2.5, 0.85, 0]);
    setStatus(pet, 'being very artistic');
    scene.add(cup);
    holdPose(pet, 'five', angleTo(pet, place), place);
    say(`${pet.data.name} is drawing something in the foam. Guess what it is!`);
    // drawn in stages, with a chance to guess at each one
    const options = shuffled([
      key,
      ...shuffled(Object.keys(FOAM_ART).filter((other) => other !== key)).slice(0, FOAM_CHOICES - 1),
    ]);
    let guess = null;
    showGameButtons(options.map((option) => [FOAM_LABELS[option], () => (guess ??= option)]));
    let pours = 0;
    for (; pours < POURING.pours && !guess; pours++) {
      holdPose(pet, pours % 2 ? 'five' : 'sit', angleTo(pet, place), place);
      paint(POURING.firstAmount + pours * POURING.amountEach);
      sound.tone(420 + pours * 60, 520 + pours * 60, 0.12, 'sine', 0.07);
      yield seconds(1.3);
    }
    for (let time = 0; time < POURING.extraSeconds && !guess; time += POURING.checkEvery)
      yield POURING.checkEvery;
    hideGameButtons();
    paint(1);
    const isRight = guess === key;
    if (isRight) sound.yay();
    say(
      isRight
        ? `${FOAM_LABELS[key]}! ${pours < POURING.quickGuess ? 'And so quickly, too.' : 'Art is about being understood.'}`
        : `It was ${FOAM_LABELS[key].toLowerCase()}. ${pet.data.name} calls it an early work.`,
    );
    emitParticles(isRight ? 'star' : 'heart', place.clone().setY(0.5), 4);
    yield seconds(2.4);
    earnCoins(
      isRight ? Math.max(2, POURING.bestReward - pours) : 1,
      'cfoam',
      REWARDS.milkFoamArt.cooldownSeconds,
    );
    yield* celebrate(pet, 10);
  } finally {
    hideGameButtons();
    scene.remove(cup);
    cup.traverse((part) => part.geometry?.dispose());
  }
}
