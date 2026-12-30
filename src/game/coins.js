import { sound } from '../audio/sound-effects.js';
import { extensible } from '../core/extensible.js';
import { byId } from '../core/helpers.js';
import { savedGame } from '../save/game-save.js';
import { clock } from '../state/clock.js';
import { updateHud } from '../ui/hud.js';

export const earnCooldowns = {};

export const earnCoins = extensible(function (n, k, cd = 0) {
  if (cd && earnCooldowns[k] > clock.now) {
    return;
  }
  earnCooldowns[k] = clock.now + cd;
  savedGame.coins += n;
  sound.coin();
  updateHud();
  const e = byId('plus');
  pendingCoins = e.classList.contains('on') ? pendingCoins + n : n;
  e.textContent = '+' + pendingCoins;
  e.classList.add('on');
  clearTimeout(pendingCoinsTimer);
  pendingCoinsTimer = setTimeout(() => e.classList.remove('on'), 1300);
});

export let pendingCoins = 0;
export let pendingCoinsTimer = 0;
