/** Steps shared by everything pets do at the café. */
import { hashString } from '../../audio/recorded-voices.js';
import { sound } from '../../audio/sound-effects.js';
import { CAFE_MENU, FRIENDSHIP_STEP, FRIENDSHIP_WORDS } from '../../config/cafe.js';
import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { changeNeed } from '../../game/session.js';
import { refreshFriendWall } from '../../outings/cafe/index.js';
import { menuModel } from '../../outings/cafe/menu-models.js';
import { guests } from '../../outings/destinations.js';
import { angleTo } from '../../pets/behavior/furniture-use.js';
import { changeBond } from '../../pets/social/park-regulars.js';
import { bondKey, noseReach } from '../../pets/social/together.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, playScript } from '../../scripting/script-runner.js';

const MAT_TOP = 0.05;
const BITES = { food: 6, drink: 9 };
const BITE_SECONDS = { food: 0.42, drink: 0.3 };

export const menuFor = (pet) =>
  CAFE_MENU.filter((item) => !item.for || item.for === (pet.model.cat ? 'cat' : 'dog'));

/** Every pet has a usual, always the same one. */
export function usualOrderOf(pet) {
  const menu = menuFor(pet);
  return menu[hashString({ ...pet.data, id: pet.data.id + 'cafe' }) % menu.length];
}

export const ringBell = () => {
  sound.tone(1760, 1760, 0.5, 'sine', 0.16);
  sound.tone(2640, 2640, 0.35, 'sine', 0.06);
};

/** Puts an order down on the ground or a mat. Call `clearAway` when it is finished. */
export function serve(item, x, z, height = MAT_TOP) {
  const dish = menuModel(item);
  dish.position.set(x, height, z);
  scene.add(dish);
  return dish;
}

export function clearAway(dish) {
  scene.remove(dish);
  dish.traverse((part) => part.geometry?.dispose());
}

/** Where a pet stands to eat from `x, z`, on the side away from the table. */
export const besideTheDish = (pet, x, z, side) => [x + side * (noseReach(pet) * 0.92 + 0.1), z + 0.05];

export function* eatFrom(pet, dish, item) {
  const kind = item.water > item.food ? 'drink' : 'food';
  holdPose(pet, 'eat', angleTo(pet, dish.position), null);
  yield seconds(0.5);
  for (let bite = 0; bite < BITES[kind]; bite++) {
    holdPose(pet, 'eat', angleTo(pet, dish.position), null);
    pet.open(0.14);
    if (kind === 'food') sound.crunch();
    else sound.tone(randomBetween(620, 520), 780, 0.05, 'sine', 0.06);
    dish.scale.y = 1 - ((bite + 1) / BITES[kind]) * 0.6;
    if (bite % 3 === 0) emitParticles(kind === 'food' ? 'dirt' : 'drop', dish.position, 1, { z: 0.05, g: 3 });
    yield BITE_SECONDS[kind];
  }
  changeNeed(pet, 'food', item.food);
  changeNeed(pet, 'water', item.water);
}

/** Moves two pets closer as friends. Says how well they know each other now, if that just changed. */
export function growFriendship(pet, friend, points) {
  const key = bondKey(pet, friend);
  const levelOf = (total) => Math.min(FRIENDSHIP_WORDS.length - 1, Math.floor(total / FRIENDSHIP_STEP));
  const before = savedGame.bond[key] || 0;
  savedGame.bond[key] = before + points;
  const level = levelOf(before + points);
  refreshFriendWall();
  return level > levelOf(before) ? FRIENDSHIP_WORDS[level] : null;
}

/** Holds a guest still so an activity can direct it. Let it go again with `releaseCrew`. */
export function borrowGuest(guest) {
  const script = playScript(
    [guest],
    (function* () {
      for (;;) yield seconds(0.5);
    })(),
  );
  script.key = 'crew';
  return { q: guest, s: script };
}

/** Guests who are free, the least familiar first. */
export const freeGuests = (pet) =>
  guests
    .filter((guest) => guest.root.visible && guest.activity !== 'bath')
    .sort((a, b) => changeBond(pet, a) - changeBond(pet, b));
