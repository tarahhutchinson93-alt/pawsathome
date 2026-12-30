/**
 * Quirks: two each, found out by living with them
 */
import { REWARDS } from '../../config/rewards.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { currentPlaceKey } from '../../house/travel.js';
import { writeDiary } from './nature.js';
import { saveGame } from '../../save/game-save.js';

export let QUIRK_KEYS;

export const QUIRKS = {
  sun: ['Sun worshipper', 'follows the sunny patch around the room'],
  sock: ['Sock collector', 'cannot leave a sock alone'],
  upside: ['Upside-down sleeper', 'naps with all four paws in the air'],
  water: ['Water baby', 'will splash in anything wet'],
  bathno: ['Bath hater', 'thinks the bath is a trap'],
  singer: ['Singer', 'sings when the mood strikes'],
  zoomer: ['Night racer', 'gets sudden zoomies for no reason'],
  digger: ['Born digger', 'digs holes, plants and pillows'],
  hoard: ['Toy hoarder', 'carries every toy back to bed'],
  burrow: ['Burrower', 'likes to be tucked in somewhere small'],
  shadow: ['Shadow', 'goes where their friend goes'],
  starer: ['Wall starer', 'watches things nobody else can see'],
  spinner: ['Triple turner', 'always circles three times before lying down'],
  drama: ['Drama queen', 'sighs loudly about everything'],
  greeter: ['Doorkeeper', 'waits by the door, just in case'],
  twitch: ['Dream runner', 'runs in their sleep'],
};

export function quirks(d) {
  if (!Array.isArray(d.qk) || d.qk.length !== 2 || d.qk.some((k) => !QUIRKS[k])) {
    const s = (d.id || 'x') + d.breed;
    let h = 7;
    for (let i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }
    const a = h % QUIRK_KEYS.length;
    const b = (a + 1 + ((h >>> 8) % (QUIRK_KEYS.length - 1))) % QUIRK_KEYS.length;
    d.qk = [QUIRK_KEYS[a], QUIRK_KEYS[b]];
  }
  if (!d.qf || typeof d.qf !== 'object') {
    d.qf = {};
  }
  return d;
}

export const quirk = (p, k) => !!p.data.qk && p.data.qk.includes(k);

export function noticeQuirk(pet, k) {
  if (pet.isVisitor || !quirk(pet, k) || pet.data.qf[k] || pet.loc !== currentPlaceKey()) {
    return;
  }
  pet.data.qf[k] = 1;
  writeDiary('Found out ' + pet.data.name + ' is a ' + QUIRKS[k][0].toLowerCase() + '.');
  say('You noticed something: ' + pet.data.name + ' ' + QUIRKS[k][1] + '.');
  earnCoins(REWARDS.quirkFound.coins, 'qk' + k);
  saveGame();
}

/* somewhere with room to sprawl: not in the bowls, not on a friend */

/** Runs once at start-up, in the order listed in app/features.js. */

/* somewhere with room to sprawl: not in the bowls, not on a friend */

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  QUIRK_KEYS = Object.keys(QUIRKS);
}
