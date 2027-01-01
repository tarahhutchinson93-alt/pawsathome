/** Each pet's signature habit, manners with animals and favorite spot, settled for life. */
import {
  ANIMAL_MANNERS,
  FAVORITE_SPOTS,
  MANNERS_BY_PERSONALITY,
  SIGNATURE_MOVES,
} from '../../config/own-ways.js';
import { BREEDS } from '../breeds/base-breeds.js';

/** The FNV-1a string hash. */
const HASH = { start: 2166136261, step: 16777619, drop: 8 };

/** A steady number from a pet’s identity: the same pet always gets the same one. */
function steady(data, salt) {
  let h = HASH.start;
  for (const letter of `${data.id}|${data.name}|${salt}`) {
    h = Math.imul(h ^ letter.charCodeAt(0), HASH.step) >>> 0;
  }
  return h >>> HASH.drop;
}

const chooseFor = (data, salt, keys) => keys[steady(data, salt) % keys.length];

export function ownWaysOf(data) {
  const kind = BREEDS[data.breed].k;
  const moves = Object.keys(SIGNATURE_MOVES).filter((k) => (SIGNATURE_MOVES[k].kind ?? kind) === kind);
  return {
    move: chooseFor(data, 'move', moves),
    manners: chooseFor(data, 'animals', MANNERS_BY_PERSONALITY[data.pn] ?? Object.keys(ANIMAL_MANNERS)),
    spot: chooseFor(data, 'spot', Object.keys(FAVORITE_SPOTS)),
  };
}

/** Lines for the pet’s card. */
export function describeOwnWays(data) {
  const ways = ownWaysOf(data);
  const line = ({ n, d }) => `${n}: ${data.name} ${d}.`;
  return [
    ['Signature move', line(SIGNATURE_MOVES[ways.move])],
    ['With animals', line(ANIMAL_MANNERS[ways.manners])],
    ['Favorite spot', line(FAVORITE_SPOTS[ways.spot])],
  ];
}
