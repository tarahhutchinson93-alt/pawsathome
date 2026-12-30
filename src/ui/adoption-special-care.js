/**
 * At the adoption desk: now and then someone special is waiting
 */
import { sound } from '../audio/sound-effects.js';
import { byId, pick } from '../core/helpers.js';
import { SPECIAL_NEEDS } from '../pets/care/special-needs.js';
import { rebuildPet } from '../pets/growth/aging.js';
import { saveGame } from '../save/game-save.js';
import { stopPetScript } from '../scripting/script-runner.js';
import { adoption } from '../state/adoption.js';
import { session } from '../state/session.js';
import { createElement } from './hud.js';
import { openCard } from './pet-card.js';

export function rollSpecialPet(id) {
  if (adoption.careTouched) {
    return;
  }
  if (adoption.kind === 'pic' || adoption.kind === 'mix') {
    byId('careS').value = '';
    adoption.careSuggestion = '';
    return;
  }
  const k = adoption.kind + id;
  if (adoption.careSuggestion === k) {
    return;
  }
  adoption.careSuggestion = k;
  const pale = [
    'dalmatian',
    'cockerp',
    'snow',
    'van',
    'dane',
    'jack',
    'aussie',
    'pitmatian',
    'corgmat',
    'dalmadood',
    'boston',
    'collie',
  ].includes(id);
  const r = Math.random();
  byId('careS').value =
    r < (pale ? 0.3 : 0.07)
      ? 'deaf'
      : r < (pale ? 0.36 : 0.17)
        ? pick(['blind', 'three', 'threef', 'wheels', 'wobbly', 'oneeye'])
        : '';
}

export function drawCareOptions(p) {
  const d = p.data;
  byId('cCr').replaceChildren(
    ...[
      ['', 'None'],
      ...Object.entries(SPECIAL_NEEDS).map(([k, v]) => [
        k,
        v.n.replace(', one at the ', ' (').replace(' missing', ')'),
      ]),
    ].map(([k, n]) => {
      const b = createElement(
        'button',
        n,
        () => {
          if ((d.cr || '') === k) {
            return;
          }
          if (k) {
            d.cr = k;
          } else {
            delete d.cr;
          }
          stopPetScript(p);
          p.set('idle');
          rebuildPet(p);
          sound.pop();
          saveGame();
          openCard(session.selectedPet === p ? session.selectedPet : p);
        },
        (d.cr || '') === k,
      );
      b.id = 'cr-' + k;
      return b;
    }),
  );
  byId('cCrn').textContent = d.cr
    ? 'At home: ' + SPECIAL_NEEDS[d.cr].tip
    : 'If your own pet has special needs, choose it here and ' + d.name + ' will live that way too.';
}
