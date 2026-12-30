/** Slow, warm things to do: toasting biscuits, story time and a cuddle under a blanket. */
import { celebrate, clearTheView, leapDown, leapOnto, overTime, walkAllTheWay } from '../activity-kit.js';
import { clearAway, growFriendship } from './cafe-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { CAFE_STORIES } from '../../config/cafe-stories.js';
import { TOASTING } from '../../config/cafe.js';
import { REWARDS } from '../../config/rewards.js';
import { color, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { group, sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { petsHere } from '../../house/travel.js';
import { frameActivity } from '../../input/overview.js';
import { gatherFamily, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { FIREPLACE, STORY_CORNER, storyBook, toastingFork } from '../../outings/cafe/cozy-models.js';
import { CUSHION_NEST } from '../../outings/cafe/furnishings.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { noseReach } from '../../pets/social/together.js';
import { holdPose, stopPetScript, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

const crackle = () => sound.tone(randomBetween(900, 500), 160, 0.035, 'square', 0.02);

/* ---------- toasting biscuits ---------- */

const FORK = { x: 5.05, y: 0.62, z: -3.2, length: 1.12 };
const TOAST_SEAT = { x: 4.65, z: -2.55 };
const TOAST_COLORS = { raw: '#f6e3bd', golden: '#dc9440', burnt: '#3d2a22' };
const CRACKLE_CHANCE = 0.12;
const BITES = 3;
const FLAMES = { x: FIREPLACE.x - 0.1, z: FIREPLACE.z + 0.5 };
/** The floor in front of the fire, kept free so you can see the biscuit. */
const HEARTHSIDE = { x: FIREPLACE.x - 0.6, z: -1.6, radius: 2.2 };

function toastColor(progress) {
  const { from, to } = TOASTING.golden;
  const middle = (from + to) / 2;
  return progress < middle
    ? color(TOAST_COLORS.raw).lerp(color(TOAST_COLORS.golden), progress / middle)
    : color(TOAST_COLORS.golden).lerp(color(TOAST_COLORS.burnt), (progress - middle) / (1 - middle));
}

/** Browns the biscuit until the player takes it off the fire. Returns how far it got, from 0 to 1. */
function* toastOne(biscuit) {
  let isTaken = false;
  let progress = 0;
  const duration = randomBetween(TOASTING.seconds.slowest, TOASTING.seconds.fastest);
  showGameButtons([['Take it off!', () => (isTaken = true)]]);
  while (!isTaken && progress < 1) {
    progress = Math.min(1, progress + clock.frameSeconds / duration);
    biscuit.material.color.copy(toastColor(progress));
    if (chance(CRACKLE_CHANCE)) crackle();
    yield seconds(0);
  }
  hideGameButtons();
  return progress;
}

function verdict(progress, name) {
  const { from, to } = TOASTING.golden;
  if (progress < from) return `A bit pale, but warm. ${name} is not complaining.`;
  if (progress <= to) return 'Golden all over. Perfect!';
  return progress < 1
    ? 'Extra crunchy. A bold choice.'
    : 'That one is mostly charcoal. We shall call it rustic.';
}

export function* toastBiscuits(pet) {
  const fork = toastingFork(FORK.length);
  const { biscuit } = fork.userData;
  const overFire = vec3(FORK.x, FORK.y, FORK.z);
  let golden = 0;
  try {
    frameActivity(pet, () => [FIREPLACE.x - 0.85, 0.62, -3.1, 3.4, 3.9, 0.2, 0.12]);
    setStatus(pet, 'toasting biscuits');
    yield* walkAllTheWay(pet, TOAST_SEAT.x, TOAST_SEAT.z);
    fork.position.copy(overFire);
    fork.rotation.y = Math.atan2(FORK.z - FLAMES.z, FLAMES.x - FORK.x);
    scene.add(fork);
    say('Not too pale, not too dark. Watch the color!');
    for (let round = 0; round < TOASTING.rounds; round++) {
      clearTheView(HEARTHSIDE.x, HEARTHSIDE.z, HEARTHSIDE.radius, [pet]);
      biscuit.visible = true;
      biscuit.material.color.set(TOAST_COLORS.raw);
      holdPose(pet, 'sit', angleTo(pet, FIREPLACE) - 0.3, biscuit.getWorldPosition(vec3(0, 0, 0)));
      yield seconds(1.2);
      const progress = yield* toastOne(biscuit);
      const isGolden = progress >= TOASTING.golden.from && progress <= TOASTING.golden.to;
      if (isGolden) {
        golden++;
        sound.coin();
        emitParticles('star', biscuit.getWorldPosition(vec3(0, 0, 0)), 5, { z: 0.12 });
      } else if (progress > TOASTING.golden.to)
        emitParticles('smoke', biscuit.getWorldPosition(vec3(0, 0, 0)), 4, { z: 0.2, vy: 0.5 });
      say(verdict(progress, pet.data.name));
      yield seconds(0.8);
      biscuit.visible = false;
      holdPose(pet, 'gnaw', 0.4, null);
      for (let bite = 0; bite < BITES; bite++) {
        sound.crunch();
        pet.open(0.15);
        yield seconds(0.4);
      }
      changeNeed(pet, 'food', 3);
      pet.delight = isGolden ? 1 : 0.4;
    }
    const isPerfect = golden === TOASTING.rounds;
    if (isPerfect) sound.yay();
    say(
      isPerfect
        ? `Three perfect biscuits. ${pet.data.name} has found a calling.`
        : `${golden} of ${TOASTING.rounds} golden, and all of them gone.`,
    );
    earnCoins(REWARDS.toastBiscuits.coins + golden * 2, 'ctoast', REWARDS.toastBiscuits.cooldownSeconds);
    yield* celebrate(pet, 8 + golden * 3);
  } finally {
    hideGameButtons();
    clearAway(fork);
  }
}

/* ---------- story time ---------- */

const MOST_LISTENERS = 4;
const BOOKS_ON_OFFER = 3;
const BOOK_COLORS = ['#5a6bb0', '#e8735f', '#d98fae', '#6fae7c', '#5fa9c8'];
const BOOK = { x: STORY_CORNER.x, z: STORY_CORNER.z - 1.05 };
/** Where the listeners sit, as steps to the side of the book and toward you. Nobody blocks the pictures. */
const SEATS = [
  [-1.05, 0.55],
  [1.05, 0.55],
  [-1.75, 0.05],
  [1.75, 0.05],
  [-1.6, 1.15],
];
const WIDER_FOR_BIG_PETS = 0.7;
const FRIENDSHIP_PER_STORY = 0.5;

/** What listeners do when the story takes a turn. */
const REACTIONS = {
  delight(pet) {
    pet.hop(0.14);
    pet.delight = 1;
  },
  boop: (pet) => holdPose(pet, 'five', pet.yaw),
  sing(pet) {
    pet.open(0.6);
    emitParticles('note', pet.headPos(), 2);
  },
  lookUp: (pet) => holdPose(pet, 'sit', pet.yaw, vec3(pet.pos.x, 3, pet.pos.z - 1)),
  cuddle(pet) {
    holdPose(pet, pet.model.cat ? 'loaf' : 'lie', pet.yaw);
    pet.slowBlink();
    emitParticles('heart', pet.headPos(), 1);
  },
  hide(pet) {
    holdPose(pet, 'crouch', pet.yaw);
    pet.shake2 = 0.5;
  },
  sniff: (pet) => holdPose(pet, 'sniff', pet.yaw),
  spin(pet) {
    if (pet.model.cat) holdPose(pet, 'stretch', pet.yaw);
    else {
      holdPose(pet, 'stand', pet.yaw);
      pet.spinT = 1;
    }
  },
  cheer(pet) {
    pet.hop(0.2);
    emitParticles('star', pet.headPos(), 2);
  },
  howl(pet) {
    pet.open(0.8);
    pet.wag = 1;
  },
};
/** The reactions where the listeners make some noise. */
const NOISY = ['sing', 'cheer', 'howl'];

export function* storyTime(pet) {
  const crew = gatherFamily(pet, MOST_LISTENERS);
  const listeners = [pet, ...crew.map(({ q }) => q)];
  let book = null;
  const tell = (text) => say(text.replaceAll('{pet}', pet.data.name));
  const lookAtBook = (listener) =>
    holdPose(listener, 'sit', angleTo(listener, BOOK), vec3(BOOK.x, 0.62, BOOK.z));
  try {
    frameActivity(pet, () => [STORY_CORNER.x, 0.5, STORY_CORNER.z - 0.45, 4.3, 4.3, 0.34, 0]);
    setStatus(pet, 'choosing a book');
    // the bigger the listener, the further to the side, so that everybody can see the pictures
    const seatOf = (i) => {
      const [side, forward] = SEATS[i];
      const extra = Math.sign(side) * noseReach(listeners[i]) * WIDER_FOR_BIG_PETS;
      return freeCell(BOOK.x + side + extra, BOOK.z + forward);
    };
    listeners.forEach((listener, i) => i && walkTo(listener, ...seatOf(i), true));
    yield* walkAllTheWay(pet, ...seatOf(0));
    const day = new Date().getDate();
    const offer = Array.from(
      { length: BOOKS_ON_OFFER },
      (_, i) => CAFE_STORIES[(day + i * 2) % CAFE_STORIES.length],
    );
    const story =
      offer[
        yield* pickOne(
          'Which one shall we read?',
          offer.map(({ title }) => title),
        )
      ];
    yield untilStill(...listeners);
    book = storyBook(BOOK_COLORS[CAFE_STORIES.indexOf(story)]);
    book.position.set(BOOK.x, 0, BOOK.z);
    book.userData.turnTo(story.pages[0].scene);
    scene.add(book);
    sound.pop();
    clearTheView(BOOK.x, STORY_CORNER.z, STORY_CORNER.radius, listeners);
    listeners.forEach(lookAtBook);
    for (const listener of listeners) setStatus(listener, 'listening to a story');
    tell(story.opening);
    yield seconds(4);
    for (const page of story.pages) {
      book.userData.turnTo(page.scene);
      sound.tone(700, 300, 0.12, 'sine', 0.05);
      listeners.forEach(lookAtBook);
      const labels = page.choices.map(([label]) => label.replaceAll('{pet}', pet.data.name));
      const [, line, reaction] = page.choices[yield* pickOne(page.ask, labels)];
      tell(line);
      yield seconds(0.6);
      if (NOISY.includes(reaction)) sound.voice(pet);
      for (const listener of listeners) {
        REACTIONS[reaction](listener);
        yield seconds(0.25);
      }
      yield seconds(3);
    }
    listeners.forEach(lookAtBook);
    tell(story.ending);
    yield seconds(1.4);
    for (const listener of listeners) {
      holdPose(listener, listener.model.cat ? 'loaf' : 'chin', listener.yaw, null);
      listener.yawn();
      changeNeed(listener, 'joy', 10);
      changeNeed(listener, 'energy', 6);
    }
    for (const { q } of crew) growFriendship(pet, q, FRIENDSHIP_PER_STORY);
    yield seconds(2.8);
    earnCoins(REWARDS.cafeStory.coins, 'cstory', REWARDS.cafeStory.cooldownSeconds);
    yield* celebrate(pet, 6);
  } finally {
    if (book) clearAway(book);
    releaseCrew(crew);
  }
}

/* ---------- under a blanket ---------- */

const NEST_TOP = 0.17;
const NEST_RADIUS = 1.1;
const COZY_ENOUGH = 4;
const BLANKET = { small: 0.3, tuckSwell: 0.06, gone: 0.9 };
const SNORE_EVERY = 1.5;
const FIRE_CRACKLE_CHANCE = 0.03;
const LULLABY = [523, 494, 440, 392, 440, 494, 523, 392];
const NAP_SECONDS = 7;

/** A soft hump over the back of a pet lying down, leaving the head out. */
function blanketFor(pet) {
  const size = pet.root.scale.x;
  const { L, Rb } = pet.model;
  const blanket = group(
    sphere(1, fabric('#e98f9f'), 0, 0, 0, Rb * 2.5, Rb * 2.35, L * 0.72, 30),
    sphere(1, fabric('#fff1dc'), 0, 0, L * 0.3, Rb * 2.42, Rb * 2.3, L * 0.32, 30),
  );
  blanket.userData.size = size;
  return blanket;
}

/** Anybody already napping in the cushions gets up and lets your pet have a turn. */
function makeRoomInNest(pet) {
  for (const other of petsHere()) {
    const isInNest = Math.hypot(other.pos.x - CUSHION_NEST.x, other.pos.z - CUSHION_NEST.z) < NEST_RADIUS;
    if (other !== pet && isInNest) stopPetScript(other);
  }
}

export function* tuckIn(pet) {
  const blanket = blanketFor(pet);
  let warmth = 0;
  let wish = null;
  let isTucked = false;
  const lullaby = () => {
    LULLABY.forEach((note, i) => sound.tone(note, note, 0.42, 'sine', 0.07, i * 0.34));
    emitParticles('note', pet.headPos(), 3);
  };
  try {
    frameActivity(pet, () => [CUSHION_NEST.x - 0.1, 0.5, CUSHION_NEST.z, 3.2, 3.6, 0.36, 0.1]);
    setStatus(pet, 'getting cozy');
    yield* walkAllTheWay(pet, CUSHION_NEST.x, CUSHION_NEST.z + 1.2);
    makeRoomInNest(pet);
    yield* leapOnto(pet, CUSHION_NEST.x, NEST_TOP, CUSHION_NEST.z);
    holdPose(pet, 'lie', 0.75, null);
    yield seconds(1);
    say(`${pet.data.name} is waiting to be tucked in.`);
    showGameButtons([
      ['Pull up the blanket', () => (wish = 'blanket')],
      ['Scratch behind the ears', () => (wish = 'scratch')],
      ['Hum a little song', () => (wish = 'song')],
    ]);
    while (warmth < COZY_ENOUGH) {
      if (chance(FIRE_CRACKLE_CHANCE)) crackle();
      yield seconds(0);
      if (!wish) continue;
      const chosen = wish;
      wish = null;
      warmth++;
      if (chosen === 'blanket') {
        if (!isTucked) {
          isTucked = true;
          pet.root.updateMatrixWorld();
          pet.bones.body.getWorldPosition(blanket.position);
          blanket.rotation.y = pet.yaw;
          scene.add(blanket);
          yield* overTime(0.8, (progress) =>
            blanket.scale.setScalar(blanket.userData.size * (BLANKET.small + (1 - BLANKET.small) * progress)),
          );
          say('All the way up. No drafts.');
        } else {
          say('Snug as can be. One more tuck, just in case.');
          yield* overTime(0.5, (progress) =>
            blanket.scale.setScalar(
              blanket.userData.size * (1 + Math.sin(progress * Math.PI) * BLANKET.tuckSwell),
            ),
          );
        }
      } else if (chosen === 'scratch') {
        pet.delight = 1;
        pet.slowBlink();
        if (pet.model.cat) sound.purr();
        emitParticles('heart', pet.headPos(), 2);
        say(pick(['Right there. Do not stop.', `${pet.data.name} has gone completely floppy.`]));
        yield seconds(1.4);
      } else {
        lullaby();
        say(pick(['Eyelids are getting heavy…', 'Even the fire seems to be listening.']));
        pet.yawn();
        yield seconds(2.4);
      }
    }
    hideGameButtons();
    holdPose(pet, 'sleep', pet.yaw, null);
    pet.isDozing = true;
    setStatus(pet, 'fast asleep by the fire');
    say(`${pet.data.name} is fast asleep.`);
    for (let time = 0; time < NAP_SECONDS; time += SNORE_EVERY) {
      emitParticles('z', pet.headPos(), 1, { z: 0.15 });
      changeNeed(pet, 'energy', 5);
      yield SNORE_EVERY;
    }
    pet.isDozing = false;
    yield* overTime(0.5, (progress) =>
      blanket.scale.setScalar(blanket.userData.size * (1 - progress * BLANKET.gone)),
    );
    scene.remove(blanket);
    holdPose(pet, 'stretch', pet.yaw);
    pet.yawn();
    yield seconds(1.5);
    earnCoins(REWARDS.cozyNap.coins, 'ctuck', REWARDS.cozyNap.cooldownSeconds);
    yield* leapDown(pet, CUSHION_NEST.x - 0.2, CUSHION_NEST.z + 1.3);
    yield* celebrate(pet, 14);
  } finally {
    hideGameButtons();
    pet.isDozing = false;
    clearAway(blanket);
  }
}
