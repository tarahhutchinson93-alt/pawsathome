import { sound } from '../audio/sound-effects.js';
import { clamp, lerp } from '../core/helpers.js';
import { GRID_DIRECTIONS, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import {
  bindSteering,
  buttonBar,
  createIceMaze,
  hintButton,
  iceMovesFrom,
  slideOnIce,
} from './brain-teasers.js';
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';

export function iceMaze(l) {
  const n = Math.min(12, 7 + ((l / 2) | 0));
  const B = createIceMaze(n, Math.min(15, 4 + l));
  const { W, g, par } = B;
  let at = 0;
  let mv = 0;
  let an = 0;
  let over = false;
  let hint = -1;
  const cv = document.createElement('canvas');
  const Q = 40;
  const x = cv.getContext('2d');
  cv.width = cv.height = n * Q;
  cv.className = 'gmaze';
  puzzle.state = {
    B,
  };
  cv.setAttribute('aria-label', 'Icy pond. Use the arrow keys or the buttons below.');
  let px = 0;
  let py = 0;
  const back = [];
  const draw = () => {
    x.fillStyle = '#dff1f8';
    x.fillRect(0, 0, n * Q, n * Q);
    x.strokeStyle = '#c3e2ee';
    x.lineWidth = 1.5;
    for (let i = 1; i < n; i++) {
      x.beginPath();
      x.moveTo(i * Q, 0);
      x.lineTo(i * Q, n * Q);
      x.moveTo(0, i * Q);
      x.lineTo(n * Q, i * Q);
      x.stroke();
    }
    W.forEach((v, i) => {
      if (!v) {
        return;
      }
      const X = (i % n) * Q;
      const Y = ((i / n) | 0) * Q;
      x.fillStyle = '#8f99a3';
      x.beginPath();
      x.roundRect(X + 4, Y + 6, Q - 8, Q - 10, 11);
      x.fill();
      x.fillStyle = '#fff';
      x.beginPath();
      x.roundRect(X + 5, Y + 4, Q - 10, 14, 8);
      x.fill();
    });
    const X = (g % n) * Q + Q / 2;
    const Y = ((g / n) | 0) * Q + Q / 2;
    x.fillStyle = '#f0893a';
    x.beginPath();
    x.ellipse(X - 2, Y, 12, 7.5, 0, 0, 7);
    x.fill();
    x.beginPath();
    x.moveTo(X + 7, Y);
    x.lineTo(X + 16, Y - 8);
    x.lineTo(X + 16, Y + 8);
    x.fill();
    x.fillStyle = '#2b1d14';
    x.beginPath();
    x.arc(X - 8, Y - 1.5, 1.8, 0, 7);
    x.fill();
    const A = px * Q + Q / 2;
    const C = py * Q + Q / 2;
    x.fillStyle = '#c9581c';
    x.beginPath();
    x.ellipse(A, C + 5, 8.5, 7, 0, 0, 7);
    x.fill();
    for (const [a, b] of [
      [-9, -2],
      [-3.4, -8],
      [3.4, -8],
      [9, -2],
    ]) {
      x.beginPath();
      x.arc(A + a, C + b, 3.2, 0, 7);
      x.fill();
    }
    if (hint >= 0) {
      x.strokeStyle = '#c9581c';
      x.lineWidth = 5;
      x.lineCap = 'round';
      const [a, b] = GRID_DIRECTIONS[hint];
      const E = A + a * 46;
      const F = C + b * 46;
      x.beginPath();
      x.moveTo(A + a * 20, C + b * 20);
      x.lineTo(E, F);
      x.moveTo(E, F);
      x.lineTo(E - a * 10 + b * 9, F - b * 10 + a * 9);
      x.moveTo(E, F);
      x.lineTo(E - a * 10 - b * 9, F - b * 10 - a * 9);
      x.stroke();
    }
  };
  const slideTo = (t) => {
    const sx = px;
    const sy = py;
    const tx = t % n;
    const ty = (t / n) | 0;
    const d = Math.max(Math.abs(tx - sx), Math.abs(ty - sy)) * 42 + 30;
    const t0 = performance.now();
    an = 1;
    const slideStep = (now) => {
      const k = clamp((now - t0) / d, 0, 1);
      px = lerp(sx, tx, k);
      py = lerp(sy, ty, k);
      draw();
      if (k < 1 && session.openGame === 'ice') {
        requestAnimationFrame(slideStep);
      } else {
        px = tx;
        py = ty;
        an = 0;
        draw();
        if (at === g && !over) {
          over = true;
          setGameMood('yay');
          const best = mv <= par;
          setTimeout(
            () =>
              session.openGame === 'ice' &&
              winGame(
                'ice',
                best
                  ? 'The shortest way there is: ' + mv + ' slides!'
                  : 'Fish found in ' + mv + ' slides. It can be done in ' + par + '.',
                best ? 8 : 0,
              ),
            400,
          );
        }
      }
    };
    requestAnimationFrame(slideStep);
  };
  const go = (k) => {
    if (an || over || session.openGame !== 'ice') {
      return;
    }
    const t = slideOnIce(n, W, g, at, k);
    hint = -1;
    if (t === at) {
      sound.tone(180, 150, 0.06, 'triangle', 0.08);
      draw();
      return;
    }
    back.push(at);
    at = t;
    mv++;
    sound.tone(500, 300, 0.16, 'sine', 0.1);
    setGameMessage(mv + (mv === 1 ? ' slide' : ' slides') + ' so far. Shortest way: ' + par + '.');
    slideTo(t);
  };
  const pd = bindSteering(cv, go);
  setGameBody(
    cv,
    pd,
    buttonBar(
      createElement('button', 'Undo', () => {
        if (an || over || !back.length) {
          return;
        }
        at = back.pop();
        px = at % n;
        py = (at / n) | 0;
        mv--;
        hint = -1;
        sound.pop();
        setGameMessage(mv + ' slides so far. Shortest way: ' + par + '.');
        draw();
      }),
      createElement('button', 'Start over', () => {
        if (an || over) {
          return;
        }
        at = 0;
        px = py = 0;
        mv = 0;
        back.length = 0;
        hint = -1;
        sound.pop();
        setGameMessage('Back to the start. Shortest way: ' + par + ' slides.');
        draw();
      }),
      hintButton(() => {
        if (an || over) {
          return false;
        }
        hint = iceMovesFrom(n, W, at, g)[0];
        if (hint == null) {
          hint = -1;
        }
        draw();
      }),
    ),
  );
  setGameMessage(
    'Reach the fish. They only stop at rocks and edges. Shortest way: ' + par + ' slides, for 8 bonus coins.',
  );
  draw();
  cv.focus();
}
