/**
 * Pets in other rooms carry on with their day
 */
import { pick, randomBetween } from '../../core/helpers.js';
import { chance } from '../../core/units.js';
import { changeNeed } from '../../game/session.js';
import { currentPlaceKey, enterPlace, ownedRooms } from '../../house/travel.js';
import { showBowls } from './decisions.js';
import { savedGame } from '../../save/game-save.js';
import { session } from '../../state/session.js';
import { tabState } from '../../ui/pet-card.js';

export const AWAY_ACTIVITIES = [
  ['napping', ['energy', 30]],
  ['playing', ['joy', 12]],
  ['exploring', ['joy', 4]],
  ['watching birds', ['joy', 6]],
  ['snoozing in a sunny patch', ['energy', 24]],
  ['washing', ['clean', 6]],
];

export function updateAwayPet(pet, dt) {
  pet.aw = (pet.aw ?? randomBetween(20, 5)) - dt;
  if (pet.lab === '' || pet.lab == null) {
    pet.lab = pick(AWAY_ACTIVITIES)[0];
  }
  if (pet.aw > 0) {
    return;
  }
  pet.aw = randomBetween(50, 22);
  const d = pet.data;
  if (d.food < 50 && savedGame.bf > 8) {
    changeNeed(pet, 'food', 38);
    savedGame.bf = Math.max(0, savedGame.bf - 22);
    showBowls();
    pet.lab = 'eating';
  } else if (d.water < 50 && savedGame.bw > 8) {
    changeNeed(pet, 'water', 46);
    savedGame.bw = Math.max(0, savedGame.bw - 14);
    showBowls();
    pet.lab = 'drinking';
  } else if (d.energy < 45) {
    pet.lab = 'napping';
    changeNeed(pet, 'energy', 35);
  } else {
    const a = pick(AWAY_ACTIVITIES);
    pet.lab = a[0];
    changeNeed(pet, ...a[1]);
  }
  if (chance(0.42) && pet.lab !== 'napping') {
    const to = pick([...ownedRooms(), 'yard'].filter((k) => k !== pet.loc));
    if (to === currentPlaceKey() && session.mode === 'play') {
      enterPlace(pet);
    } else {
      pet.loc = to;
    }
  }
  tabState();
}
