import { sound } from '../audio/sound-effects.js';
import { byId, randomBetween } from '../core/helpers.js';
import { say } from '../game/session.js';
import { defaultHome } from '../house/room-builder.js';
import { roomName } from '../house/room-customizer.js';
import { ROOMS } from '../house/room-styles.js';
import {
  currentPlaceKey,
  enterPlace,
  isOutdoors,
  isTrip,
  ownPets,
  tripCompanions,
  visitPlace,
} from '../house/travel.js';
import { OUTINGS } from '../outings/destinations.js';
import { roamTo } from '../pets/movement/personal-space.js';
import { writeDiary } from '../pets/personality/nature.js';
import { isPetFree } from '../pets/social/together.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { session } from '../state/session.js';
import { createElement, updateHud } from './hud.js';

export function openMap() {
  const L = byId('mapL');
  byId('map').hidden = false;
  const row = (k) => {
    const own = isOutdoors(k) || savedGame.homes[k];
    const who = ownPets()
      .filter((p) => p.loc === k)
      .map((p) => p.data.name);
    const li = createElement('li');
    const w = createElement('div');
    const b = createElement(
      'button',
      own ? (currentPlaceKey() === k ? 'You’re here' : 'Go') : 'Add · ' + ROOMS[k].p,
      () => {
        if (own) {
          visitPlace(k);
          return;
        }
        const c = ROOMS[k].p;
        if (savedGame.coins < c) {
          byId('mapN').textContent =
            'The ' + ROOMS[k].n.toLowerCase() + ' needs ' + (c - savedGame.coins) + ' more coins.';
          return;
        }
        savedGame.coins -= c;
        savedGame.homes[k] = defaultHome(k);
        sound.yay();
        updateHud();
        saveGame();
        writeDiary('We added a ' + ROOMS[k].n.toLowerCase() + ' to the house.');
        visitPlace(k);
        say('Welcome to your new ' + ROOMS[k].n.toLowerCase() + '!');
      },
    );
    b.disabled = own && currentPlaceKey() === k;
    w.append(
      createElement('strong', isOutdoors(k) ? OUTINGS[k].n : roomName(k)),
      createElement(
        'span',
        who.length
          ? who.join(', ')
          : isTrip(k)
            ? OUTINGS[k].d
            : own
              ? 'Nobody here right now'
              : 'Not built yet',
      ),
    );
    li.append(w, b);
    return li;
  };
  L.replaceChildren(...[...Object.keys(ROOMS), 'yard'].map(row));
  byId('mapO').replaceChildren(...Object.keys(OUTINGS).filter(isTrip).map(row));
  byId('mapB').replaceChildren(
    ...ownPets().map((p) => {
      const q = createElement(
        'button',
        p.data.name,
        () => {
          if (p === session.selectedPet) {
            return;
          }
          tripCompanions[p.data.id] = tripCompanions[p.data.id] === false;
          sound.pop();
          openMap();
        },
        p === session.selectedPet || tripCompanions[p.data.id] !== false,
      );
      q.id = 'br-' + p.data.id;
      return q;
    }),
  );
  byId('mapN').textContent =
    'You have ' + savedGame.coins + ' coins. Pets wander between rooms by themselves.';
  byId('mapX').focus();
}

export function callAll() {
  byId('map').hidden = true;
  sound.tone(660, 880, 0.18, 'triangle', 0.2);
  sound.tone(880, 660, 0.2, 'triangle', 0.2, 0.2);
  let n = 0;
  for (const p of ownPets()) {
    if (p.loc !== currentPlaceKey()) {
      setTimeout(
        () => {
          if (p.loc !== currentPlaceKey()) {
            enterPlace(p);
          }
        },
        (p.model.cat ? 1800 : 300) + n++ * 500 + randomBetween(900),
      );
    } else if (isPetFree(p) && !p.model.cat) {
      roamTo(p, randomBetween(1, -1), 1.4, true);
    }
  }
  say(n ? 'Calling everyone…' : 'Everyone is already here.');
}
