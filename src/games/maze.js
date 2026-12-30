import { sound } from '../audio/sound-effects.js';
import { pick } from '../core/helpers.js';
import { GRID_DIRECTIONS, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';
import { svgIcon } from '../ui/icons.js';

export function maze(l) {
  const n = Math.min(13, 6 + l);
  const W = [...Array(n * n)].map(() => [1, 1, 1, 1]);
  const seen = new Set([0]);
  const st = [0];
  while (st.length) {
    const c = st[st.length - 1];
    const x = c % n;
    const y = (c / n) | 0;
    const o = [];
    GRID_DIRECTIONS.forEach(([a, b], i) => {
      const X = x + a;
      const Y = y + b;
      if (X >= 0 && Y >= 0 && X < n && Y < n && !seen.has(X + Y * n)) {
        o.push([X + Y * n, i]);
      }
    });
    if (!o.length) {
      st.pop();
      continue;
    }
    const [q, i] = pick(o);
    W[c][i] = 0;
    W[q][(i + 2) % 4] = 0;
    seen.add(q);
    st.push(q);
  }
  for (let i = 0; i < n * 0.7; i++) {
    const x = (1 + Math.random() * (n - 2)) | 0;
    const y = (1 + Math.random() * (n - 2)) | 0;
    W[x + y * n][1] = 0;
    W[x + 1 + y * n][3] = 0;
  }
  let at = 0;
  const bones = new Set();
  while (bones.size < 3) {
    const b = (Math.random() * n * n) | 0;
    if (b > n && b !== n * n - 1) {
      bones.add(b);
    }
  }
  const cv = document.createElement('canvas');
  const Q = 40;
  const x = cv.getContext('2d');
  cv.width = cv.height = n * Q + 8;
  cv.className = 'gmaze';
  cv.tabIndex = 0;
  cv.setAttribute('aria-label', 'Maze. Use the arrow keys, or the buttons below.');
  const trail = new Set([0]);
  const draw = () => {
    x.fillStyle = '#fff7e6';
    x.fillRect(0, 0, cv.width, cv.height);
    x.save();
    x.translate(4, 4);
    x.fillStyle = '#f6dfb6';
    for (const c of trail) {
      x.fillRect((c % n) * Q, ((c / n) | 0) * Q, Q, Q);
    }
    x.strokeStyle = '#8a5a34';
    x.lineWidth = 5;
    x.lineCap = 'round';
    x.beginPath();
    W.forEach((w, c) => {
      const X = (c % n) * Q;
      const Y = ((c / n) | 0) * Q;
      if (w[0]) {
        x.moveTo(X, Y);
        x.lineTo(X + Q, Y);
      }
      if (w[3]) {
        x.moveTo(X, Y);
        x.lineTo(X, Y + Q);
      }
      if (w[1] && c % n === n - 1) {
        x.moveTo(X + Q, Y);
        x.lineTo(X + Q, Y + Q);
      }
      if (w[2] && ((c / n) | 0) === n - 1) {
        x.moveTo(X, Y + Q);
        x.lineTo(X + Q, Y + Q);
      }
    });
    x.stroke();
    const paw = (X, Y, s, k) => {
      x.fillStyle = k;
      x.beginPath();
      x.ellipse(X, Y + s * 0.3, s * 0.5, s * 0.42, 0, 0, 7);
      x.fill();
      for (const [a, b] of [
        [-0.55, -0.1],
        [-0.2, -0.48],
        [0.2, -0.48],
        [0.55, -0.1],
      ]) {
        x.beginPath();
        x.arc(X + a * s, Y + b * s, s * 0.18, 0, 7);
        x.fill();
      }
    };
    for (const b of bones) {
      const X = (b % n) * Q + Q / 2;
      const Y = ((b / n) | 0) * Q + Q / 2;
      x.fillStyle = '#d9b36a';
      x.fillRect(X - 8, Y - 3, 16, 6);
      for (const a of [-8, 8]) {
        for (const c of [-3, 3]) {
          x.beginPath();
          x.arc(X + a, Y + c, 4, 0, 7);
          x.fill();
        }
      }
    }
    const h = n * n - 1;
    const hx = (h % n) * Q + Q / 2;
    const hy = ((h / n) | 0) * Q + Q / 2;
    x.fillStyle = bones.size ? '#d8cbb4' : '#5fae72';
    x.beginPath();
    x.moveTo(hx - 12, hy);
    x.lineTo(hx, hy - 12);
    x.lineTo(hx + 12, hy);
    x.lineTo(hx + 12, hy + 11);
    x.lineTo(hx - 12, hy + 11);
    x.fill();
    paw((at % n) * Q + Q / 2, ((at / n) | 0) * Q + Q / 2, 15, '#c9581c');
    x.restore();
  };
  const go = (i) => {
    if (session.openGame !== 'maze') {
      return;
    }
    let m = 0;
    while (!W[at][i]) {
      at += GRID_DIRECTIONS[i][0] + GRID_DIRECTIONS[i][1] * n;
      trail.add(at);
      m = 1;
      if (bones.delete(at)) {
        sound.coin();
        setGameMood('yay');
        setGameMessage(bones.size ? bones.size + ' bones left.' : 'All the bones! Now head for the house.');
        break;
      }
      const o = W[at].filter((w) => !w).length;
      if (o !== 2 || at === n * n - 1) {
        break;
      }
      if (W[at][i]) {
        break;
      }
    }
    if (m) {
      sound.tone(420, 480, 0.05, 'triangle', 0.08);
    } else {
      sound.tone(180, 150, 0.06, 'triangle', 0.08);
    }
    draw();
    if (at === n * n - 1) {
      if (bones.size) {
        setGameMessage('The house opens when you have every bone. ' + bones.size + ' left.');
      } else {
        setTimeout(() => session.openGame === 'maze' && winGame('maze', 'Home, with every bone!'), 350);
      }
    }
  };
  let sw = null;
  cv.onpointerdown = (e) => {
    sw = [e.clientX, e.clientY];
    cv.setPointerCapture(e.pointerId);
  };
  cv.onpointermove = (e) => {
    if (!sw) {
      return;
    }
    const a = e.clientX - sw[0];
    const b = e.clientY - sw[1];
    if (Math.max(Math.abs(a), Math.abs(b)) > 22) {
      go(Math.abs(a) > Math.abs(b) ? (a > 0 ? 1 : 3) : b > 0 ? 2 : 0);
      sw = [e.clientX, e.clientY];
    }
  };
  cv.onpointerup = cv.onpointercancel = () => {
    sw = null;
  };
  cv.onkeydown = (e) => {
    const i = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key);
    if (i >= 0) {
      e.preventDefault();
      e.stopPropagation();
      go(i);
    }
  };
  const pd = createElement('div');
  pd.className = 'gpad';
  for (const [i, t, a] of [
    [3, 'M15 5l-7 7 7 7', 'Left'],
    [0, 'M5 15l7-7 7 7', 'Up'],
    [2, 'M5 9l7 7 7-7', 'Down'],
    [1, 'M9 5l7 7-7 7', 'Right'],
  ]) {
    const b = createElement('button', null, () => go(i));
    b.innerHTML = svgIcon('<path d="' + t + '"/>');
    b.setAttribute('aria-label', a);
    pd.append(b);
  }
  setGameMessage('Collect 3 bones, then go to the house. Swipe, use the arrows or the buttons.');
  draw();
  setGameBody(cv, pd);
  cv.focus();
}
