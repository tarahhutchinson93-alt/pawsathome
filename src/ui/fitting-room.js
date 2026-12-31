/**
 * Trying clothes on before buying them. What a pet is trying on lives in `pet.tryingOn`, apart from
 * `pet.data.wear`, so it is never saved and nothing is paid for until the player says so.
 */
import { sound } from '../audio/sound-effects.js';
import { byId } from '../core/helpers.js';
import { emitParticles } from '../engine/particles.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { session } from '../state/session.js';
import { ITEMS_BY_ID } from '../wardrobe/base-items.js';
import { closetNote } from '../wardrobe/design-studio.js';
import { drawCloset, toggleItem } from './closet.js';
import { createElement, updateHud } from './hud.js';

export const isOwned = (item) => !item.price || savedGame.owned.includes(item.id);

const piecesOnTrial = (pet) => Object.values(pet.tryingOn).map(({ id }) => ITEMS_BY_ID[id]);

/** Puts something on for a look in the mirror, or takes it off again. */
export function tryOn(item) {
  const pet = session.selectedPet;
  if (pet.tryingOn[item.slot]?.id === item.id) delete pet.tryingOn[item.slot];
  else {
    pet.tryingOn[item.slot] = { id: item.id, c: 0 };
    pet.hop(0.1);
  }
  sound.pop();
  pet.dress();
  drawCloset();
}

/** Back on the hanger: everything, or only what is in one slot. */
export function putBack(pet, slot) {
  if (slot) delete pet.tryingOn[slot];
  else pet.tryingOn = {};
}

function buyEverything() {
  const pet = session.selectedPet;
  const chosen = Object.values(pet.tryingOn);
  const total = piecesOnTrial(pet).reduce((sum, { price }) => sum + price, 0);
  if (!chosen.length || savedGame.coins < total) return;
  savedGame.coins -= total;
  putBack(pet);
  for (const piece of chosen) {
    savedGame.owned.push(piece.id);
    toggleItem(ITEMS_BY_ID[piece.id]);
    // in the color it was tried on in
    pet.data.wear[ITEMS_BY_ID[piece.id].slot] = piece;
  }
  pet.dress();
  sound.coin();
  emitParticles('heart', pet.headPos(), 4);
  drawCloset();
  updateHud();
  saveGame();
  closetNote(chosen.length > 1 ? 'All yours!' : `${ITEMS_BY_ID[chosen[0].id].n}: all yours!`);
}

/** The bar under the clothes: what is being tried on, what it costs, and what to do about it. */
export function drawFittingBar() {
  const pet = session.selectedPet;
  const pieces = piecesOnTrial(pet);
  const bar = byId('fitting');
  bar.hidden = !pieces.length;
  if (bar.hidden) return;
  const total = pieces.reduce((sum, { price }) => sum + price, 0);
  const missing = total - savedGame.coins;
  const what = pieces.length > 1 ? `${pieces.length} things` : pieces[0].n;
  const label = createElement('p', what);
  const note = createElement('span', missing > 0 ? `Needs ${missing} more coins` : 'Just trying on');
  label.append(note);
  const back = createElement('button', 'Put back', () => {
    putBack(pet);
    sound.pop();
    pet.dress();
    drawCloset();
  });
  back.id = 'fitBack';
  const buy = createElement('button', `Buy · ${total}`, buyEverything);
  buy.id = 'fitBuy';
  buy.className = 'big';
  buy.disabled = missing > 0;
  bar.replaceChildren(label, back, buy);
}
