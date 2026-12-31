/**
 * One place to add a piece of furniture: how it looks, what it costs, which rooms it suits,
 * and what pets do with it.
 *
 *   {
 *     key: 'globe', name: 'Spinning globe', price: 30, rooms: ['den'],
 *     width: 0.7, depth: 0.7,          // floor space, in meters
 *     likedBy: { dog: 3, cat: 6 },     // how often pets choose it themselves, 0 to 10
 *     colors: ['#4a9fb8'],
 *     button: 'Spin it',               // the first choice in its menu
 *     build: (color) => model,         // facing the viewer
 *     *use(pet, item) { ... },         // what happens
 *     isForResting: true,              // instead of `use`: pets sit, nap and bounce on it (needs height and seats)
 *     craftSpots: [[x, y, z]],         // optional: where crafts can stand
 *     isFlat: true,                    // a rug: no `use`, and other things can stand on it
 *     animate: (parts, dt, now) => {}, // optional, every frame, with the model's userData
 *   }
 */
import { FURNITURE } from '../furniture-catalog.js';
import { ROOM_PICKS } from './room-picks.js';
import { ACTIONS_BY_ITEM, DEFAULT_ACTION_LABELS, RESTING_ACTIONS } from '../object-actions.js';
import { FURNITURE_USES } from '../../pets/behavior/furniture-use.js';

const roomsOf = (key) => FURNITURE[key].rooms ?? [];

export const suitsRoom = (key, roomKey) =>
  roomsOf(key).includes(roomKey) || (ROOM_PICKS[roomKey] ?? '').split(' ').includes(key);

export function defineFurniture(piece) {
  const { key, height, seats, isForResting } = piece;
  FURNITURE[key] = {
    n: piece.name,
    p: piece.price,
    w: piece.width,
    d: piece.depth,
    cols: piece.colors,
    mk: piece.build,
    rooms: piece.rooms,
    animate: piece.animate,
    ...(piece.isFlat
      ? { flat: true }
      : { use: isForResting ? 'rest' : key, like: [piece.likedBy.dog, piece.likedBy.cat] }),
    ...(height !== undefined && { h: height }),
    ...(seats && { sp: seats }),
    ...(piece.craftSpots && { craftSpots: piece.craftSpots }),
  };
  if (piece.isFlat) return;
  if (!isForResting) FURNITURE_USES[key] = piece.use;
  DEFAULT_ACTION_LABELS[key] = piece.button;
  if (isForResting) ACTIONS_BY_ITEM[key] = RESTING_ACTIONS;
}
