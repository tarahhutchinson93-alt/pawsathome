/**
 * Moving between rooms
 */
import { sound } from '../audio/sound-effects.js';
import { extensible } from '../core/extensible.js';
import { byId, randomBetween } from '../core/helpers.js';
import { goPlace } from '../game/scenes.js';
import { pets, say } from '../game/session.js';
import { ROOMS } from './room-styles.js';
import { OUTINGS, dropGuests, inviteGuests } from '../outings/destinations.js';
import { roamTo } from '../pets/movement/personal-space.js';
import { writeDiary } from '../pets/personality/nature.js';
import { savedGame } from '../save/game-save.js';
import { clock } from '../state/clock.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';

export const currentPlaceKey = () => (session.place === 'yard' ? session.outingKey : session.roomKey);
export const petsHere = () => pets.filter((p) => p.loc === currentPlaceKey());
export const ownedRooms = () => Object.keys(ROOMS).filter((k) => savedGame.homes[k]);
export const placeName = (k) =>
  OUTINGS[k]
    ? OUTINGS[k].n.toLowerCase()
    : (savedGame.homes[k] && savedGame.homes[k].nm) || ROOMS[k].n.toLowerCase();
export const ownPets = () => pets.filter((pet) => !pet.isVisitor);
export const isOutdoors = (k) => !!OUTINGS[k];
export const isTrip = (k) => isOutdoors(k) && k !== 'yard';
export const tripCompanions = {};

export const visitPlace = extensible(function (k) {
  if (session.mode !== 'play') {
    return;
  }
  const same = currentPlaceKey() === k;
  byId('map').hidden = true;
  if (same) {
    return;
  }
  const was = currentPlaceKey();
  dropGuests();
  if (isOutdoors(k)) {
    session.outingKey = k;
  } else {
    session.roomKey = k;
  }
  for (const pet of pets) {
    if (isTrip(k)) {
      if (pet === session.selectedPet || tripCompanions[pet.data.id] !== false) {
        pet.loc = k;
      }
    } else if (isTrip(was) && pet.loc === was) {
      pet.loc = k;
    } else if (
      pet.loc === was &&
      (pet === session.selectedPet ||
        (pet.model.cat ? 0.3 : 0.55) + pet.data.per.social * 0.3 > Math.random()) &&
      !(pet.activity === 'sleep' || pet.lab === 'napping')
    ) {
      pet.loc = k;
    }
  }
  if (isTrip(k)) {
    writeDiary('We went to the ' + OUTINGS[k].n.toLowerCase() + '.');
  }
  byId('fade').textContent = isTrip(k)
    ? 'Off to the ' + OUTINGS[k].n.toLowerCase() + '…'
    : isTrip(was)
      ? 'Home again'
      : '';
  goPlace(isOutdoors(k) ? 'yard' : 'room');
  if (isOutdoors(k)) {
    inviteGuests();
    say(OUTINGS[k].hi);
  }
});

export const doorAt = () =>
  session.place === 'yard'
    ? [OUTINGS[session.outingKey].b.x0 + 0.2, 0.4]
    : [roomState.halfWidth - 0.62, 1.72];

export function enterPlace(pet) {
  const d = doorAt();
  pet.loc = currentPlaceKey();
  pet.leapArc = null;
  pet.free = false;
  pet.aw = null;
  pet.pos.set(d[0] + (session.place === 'yard' ? -0.6 : 0.75), 0, d[1]);
  pet.yaw = pet.wantYaw = session.place === 'yard' ? Math.PI / 2 : -Math.PI / 2;
  pet.ground();
  pet.set('idle', {
    t: 0,
  });
  pet.lab = '';
  roamTo(pet, randomBetween(1.8, -1.8), randomBetween(1.7, 0.6), !pet.model.cat, (other) => {
    other.set('idle', {
      pose: 'stand',
      t: 1,
    });
    other.glanceTimer = 0;
    if (!other.model.cat) {
      other.delight = 0.5;
      sound.voice(other);
    } else {
      sound.trill();
    }
  });
}

export function leavePlace(p, to) {
  const d = doorAt();
  p.lab = 'wandering off';
  p.go(d[0], d[1], false, (other) => {
    other.free = true;
    other.activity = 'do';
    other.leaving = to;
    other.forcedSpeed = 1;
    other.wantYaw = session.place === 'yard' ? -Math.PI / 2 : Math.PI / 2;
    other.lvT = clock.now + 1;
  });
}
