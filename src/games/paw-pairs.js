import { sound } from '../audio/sound-effects.js';
import {
  CARD_PICTURES,
  loseGame,
  setGameBody,
  setGameMessage,
  setGameMood,
  shuffle,
  winGame,
} from './arcade.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';
import { svgIcon } from '../ui/icons.js';

export function pawPairs(l) {
  const n = Math.min(10, 4 + l);
  const c = shuffle([...Array(n * 2)].map((_, i) => i % n));
  const max = Math.round(n * 2.6 + 3);
  let open = [];
  let done = 0;
  let mv = 0;
  let lock = false;
  const g = createElement('div');
  g.className = 'gcards';
  g.style.gridTemplateColumns = 'repeat(' + (n > 8 ? 5 : 4) + ',1fr)';
  setGameMessage('Find ' + n + ' pairs. You have ' + max + ' turns.');
  c.forEach((k, i) => {
    const b = createElement('button');
    b.setAttribute('aria-label', 'Card ' + (i + 1) + ', face down');
    b.onclick = () => {
      if (lock || open.includes(b) || b.dataset.ok) {
        return;
      }
      sound.tone(520, 640, 0.06, 'triangle', 0.1);
      b.classList.add('up');
      b.style.color = CARD_PICTURES[k][0];
      b.innerHTML = svgIcon(CARD_PICTURES[k][1]);
      b.dataset.k = k;
      b.setAttribute('aria-label', 'Card ' + (i + 1) + ', picture ' + (k + 1));
      open.push(b);
      if (open.length < 2) {
        return;
      }
      mv++;
      const [x, y] = open;
      if (x.dataset.k === y.dataset.k) {
        x.dataset.ok = y.dataset.ok = 1;
        open = [];
        done++;
        setGameMood('yay');
        sound.coin();
        setGameMessage(done + ' of ' + n + ' pairs. ' + (max - mv) + ' turns left.');
        if (done === n) {
          setTimeout(
            () => session.openGame === 'memory' && winGame('memory', 'Every pair found in ' + mv + ' turns!'),
            700,
          );
        } else if (mv >= max) {
          setTimeout(
            () =>
              session.openGame === 'memory' &&
              loseGame('memory', 'Out of turns, so close! The cards get shuffled again.'),
            700,
          );
        }
      } else {
        lock = true;
        setGameMood('oops');
        setGameMessage(max - mv + ' turns left.');
        setTimeout(() => {
          for (const q of open) {
            q.classList.remove('up');
            q.innerHTML = '';
            q.setAttribute('aria-label', 'Card, face down');
          }
          open = [];
          lock = false;
          if (mv >= max && session.openGame === 'memory') {
            loseGame('memory', 'Out of turns, so close! The cards get shuffled again.');
          }
        }, 850);
      }
    };
    g.append(b);
  });
  setGameBody(g);
}
