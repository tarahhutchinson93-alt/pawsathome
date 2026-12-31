/** The shop for helpful things, on the pet card and one tap away in the menus. */
import { sound } from '../audio/sound-effects.js';
import { CARE_GEAR, EVERYDAY, PRACTICE_NAMES } from '../config/care-gear.js';
import { byId } from '../core/helpers.js';
import { emitParticles } from '../engine/particles.js';
import { startActivity } from '../activities/home/base-activities.js';
import { ownsGear, hasGear } from '../pets/care/care-gear.js';
import { fitCareGear } from '../pets/care/special-needs.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { session } from '../state/session.js';
import { taps } from '../state/taps.js';
import { createElement, updateHud } from './hud.js';
import { openCard } from './pet-card.js';
import { drawTray } from './toolbar.js';

function refresh(pet) {
  pet.dress();
  fitCareGear(pet);
  updateHud();
  saveGame();
  drawCareGear(pet);
}

function gearRow(pet, key) {
  const { name, price, does } = CARE_GEAR[key];
  const { data } = pet;
  const row = createElement('li');
  const text = createElement('div');
  text.append(createElement('strong', name), createElement('span', does));
  const isOwned = ownsGear(data, key);
  const missing = price - savedGame.coins;
  const label = isOwned ? (hasGear(data, key) ? 'Take off' : 'Put on') : `Buy · ${price}`;
  const button = createElement('button', label, () => {
    data.gear ??= {};
    if (isOwned) data.gear[key] = hasGear(data, key) ? 0 : 1;
    else {
      savedGame.coins -= price;
      data.gear[key] = 1;
      sound.coin();
      pet.delight = 1;
      emitParticles('heart', pet.headPos(), 4);
    }
    sound.pop();
    refresh(pet);
    byId(`gear-${key}`)?.focus();
  });
  button.id = `gear-${key}`;
  button.disabled = !isOwned && missing > 0;
  if (button.disabled) text.append(createElement('small', `Needs ${missing} more coins`));
  row.append(text, button);
  return row;
}

export function drawCareGear(pet) {
  const box = byId('cGear');
  const need = pet.data.cr;
  box.hidden = !need;
  if (!need) return;
  const level = pet.data.practice ?? 0;
  const list = createElement('ul');
  list.append(
    ...Object.keys(CARE_GEAR)
      .filter((key) => CARE_GEAR[key].for.includes(need))
      .map((key) => gearRow(pet, key)),
  );
  const progress = createElement(
    'p',
    `${PRACTICE_NAMES[need]}: ${'●'.repeat(level)}${'○'.repeat(EVERYDAY.mostPractice - level)}. Practice at home makes every day easier.`,
  );
  box.replaceChildren(createElement('h4', `Things that help ${pet.data.name}`), list, progress);
}

function openGear() {
  openCard(session.selectedPet);
  byId('cGear').scrollIntoView({ block: 'start' });
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  drawTray.extend(
    (base) =>
      function () {
        base();
        const pet = session.selectedPet;
        const isMenu = !session.gameButtons && !taps.openItem && !taps.openSpot;
        if (!pet?.data.cr || !isMenu || !['explore', 'wash'].includes(session.menu)) return;
        const extras = [createElement('button', 'Helpful things', openGear)];
        if (session.menu === 'explore' && session.place !== 'yard')
          extras.push(createElement('button', PRACTICE_NAMES[pet.data.cr], () => startActivity('practice')));
        for (const button of extras) button.className = 'chal';
        byId('tray').prepend(...extras);
        byId('tray').hidden = false;
      },
  );
}
