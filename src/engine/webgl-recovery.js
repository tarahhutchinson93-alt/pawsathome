import { byId } from '../core/helpers.js';
import { newView } from './camera.js';
import { reduceQuality, resizeView } from './game-loop.js';
import { createEnvironmentMap } from './renderer.js';
import { OUTINGS } from '../outings/destinations.js';
import { saveGame } from '../save/game-save.js';
import { pushToCloud } from '../save/save-sync.js';
import { freeOut } from '../seasons/seasons.js';
import { graphics } from '../state/graphics.js';
import { session } from '../state/session.js';

export const restorePicture = () => {
  graphics.isContextLost = false;
  clearTimeout(graphics.recoveryTimer);
  createEnvironmentMap();
  for (const k in OUTINGS) {
    if (OUTINGS[k].g && k !== session.outingKey) {
      freeOut(k);
    }
  }
  resizeView();
  byId('lost').hidden = true;
  setTimeout(() => {
    if (!graphics.isContextLost) {
      graphics.recoveryAttempts = 0;
    }
  }, 60000);
};

export function watchGL(c) {
  c.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (c !== graphics.renderer.domElement) {
      return;
    }
    graphics.isContextLost = true;
    graphics.recoveryAttempts++;
    saveGame();
    pushToCloud();
    reduceQuality(Math.min(2, graphics.recoveryAttempts));
    byId('lostT').textContent = 'One moment, bringing the picture back…';
    byId('lost').hidden = false;
    clearTimeout(graphics.recoveryTimer);
    graphics.recoveryTimer = setTimeout(newView, 2500);
  });
  c.addEventListener('webglcontextrestored', () => {
    if (c === graphics.renderer.domElement && graphics.isContextLost) {
      restorePicture();
    }
  });
}
