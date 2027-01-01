/** An occasional line about what a pet is up to, so it is noticed without being chatter. */
import { REMARK_EVERY } from '../../config/own-ways.js';
import { say } from '../../game/session.js';
import { currentPlaceKey } from '../../house/travel.js';
import { clock } from '../../state/clock.js';

let quietUntil = 0;

export function remark(pet, text) {
  if (pet.loc !== currentPlaceKey() || clock.now < quietUntil) return;
  quietUntil = clock.now + REMARK_EVERY;
  say(text);
}
