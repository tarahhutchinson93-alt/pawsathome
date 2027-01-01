import { sound } from '../audio/sound-effects.js';
import { byId } from '../core/helpers.js';
import { goPlace } from '../game/scenes.js';
import { pets } from '../game/session.js';
import { currentPlaceKey, isOutdoors, ownPets } from '../house/travel.js';
import { dropGuests, inviteGuests } from '../outings/destinations.js';
import { endBath } from '../pets/care/bath.js';
import { ballJoiners } from '../pets/movement/ball-play.js';
import { savedGame } from '../save/game-save.js';
import { props } from '../state/props.js';
import { session } from '../state/session.js';
import { openAdopt } from './adoption.js';
import { openCloset } from './closet.js';
import { ICONS, svgIcon } from './icons.js';
import { openCard, tabState } from './pet-card.js';
import { drawTray, setMenu } from './toolbar.js';

export const NEEDS = [
  ['food', 'Tummy', '#f0803c'],
  ['water', 'Water', '#4a9fb8'],
  ['clean', 'Clean', '#8e79cf'],
  ['joy', 'Joy', '#ec5f86'],
  ['energy', 'Energy', '#5fae72'],
  ['potty', 'Potty', '#c9963a'],
];
export const DOCK_BUTTONS = [
  ['pet', 'Pet'],
  ['food', 'Feed'],
  ['wash', 'Care'],
  ['potty', 'Potty'],
  ['play', 'Play'],
  ['trick', 'Tricks'],
  ['pals', 'Together'],
  ['explore', 'Explore'],
  ['closet', 'Closet'],
];

export function createElement(t, txt, on, pr) {
  const b = document.createElement(t);
  if (txt != null) {
    b.textContent = txt;
  }
  if (on) {
    b.onclick = on;
  }
  if (pr != null) {
    b.setAttribute('aria-pressed', pr);
  }
  return b;
}

export function updateHud() {
  byId('coinN').textContent = savedGame.coins;
  byId('clN').textContent = savedGame.coins + (savedGame.coins === 1 ? ' coin' : ' coins') + ' to spend';
  const d = session.selectedPet && session.selectedPet.data;
  if (d) {
    NEEDS.forEach(([k, , c]) => {
      const i = byId('n-' + k);
      if (i) {
        i.style.width = d[k] + '%';
        i.style.background = d[k] < 32 ? '#d9412f' : c;
      }
    });
  }
}

export function drawPetTabs() {
  const T = byId('tabs');
  T.replaceChildren(
    ...ownPets().map((pet) => {
      const b = createElement(
        'button',
        pet.data.name,
        () => {
          if (pet === session.selectedPet && pet.loc === currentPlaceKey()) {
            return openCard(pet);
          }
          selectPet(pet);
          sound.init();
          if (!pet.isDozing) {
            sound.voice(pet);
            pet.open();
          }
        },
        pet === session.selectedPet,
      );
      b.append(createElement('small', ''));
      return b;
    }),
  );
  if (ownPets().length < 6) {
    const a = createElement('button', null, () => openAdopt());
    a.className = 'add';
    a.innerHTML = svgIcon(ICONS.plus);
    a.setAttribute('aria-label', 'Adopt another pet');
    T.append(a);
  }
  byId('needs').innerHTML = NEEDS.map(([k, n]) => `<div>${n}<b><i id="n-${k}"></i></b></div>`).join('');
  const ab = createElement(
    'button',
    'About ' + (session.selectedPet ? session.selectedPet.data.name : ''),
    () => openCard(),
  );
  ab.id = 'about';
  byId('needs').append(ab);
  updateHud();
  tabState();
}

export function selectPet(pet) {
  if (pet === session.selectedPet || pet.isVisitor) {
    return;
  }
  if (props.tub.visible) {
    endBath();
    setMenu('pet');
  }
  session.selectedPet = pet;
  savedGame.sel = pets.indexOf(pet);
  if (props.ball.by == null) {
    pet.petted = 0;
  }
  ballJoiners();
  if (pet.loc !== currentPlaceKey() && session.mode === 'play') {
    dropGuests();
    if (isOutdoors(pet.loc)) {
      session.outingKey = pet.loc;
    } else {
      session.roomKey = pet.loc;
    }
    goPlace(isOutdoors(pet.loc) ? 'yard' : 'room');
    if (isOutdoors(pet.loc)) {
      inviteGuests();
    }
  }
  drawPetTabs();
  drawTray();
  if (session.mode === 'closet') {
    openCloset();
  }
}
