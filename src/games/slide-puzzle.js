import { sound } from '../audio/sound-effects.js';
import { pick } from '../core/helpers.js';
import { setGameBody, setGameMessage, setGameMood, snapPet, winGame } from './arcade.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';

export function slidePuzzle(l) {
  const n = l < 3 ? 3 : l < 9 ? 4 : 5;
  const c0 = snapPet();
  const c = document.createElement('div');
  c.className = 'gslide';
  c.style.gridTemplateColumns = 'repeat(' + n + ',1fr)';
  const b = [...Array(n * n)].map((_, i) => i);
  let z = n * n - 1;
  let mv = 0;
  const swap = (i) => {
    b[z] = b[i];
    b[i] = n * n - 1;
    z = i;
  };
  const near = (i) => {
    const a = (i % n) - (z % n);
    const d = ((i / n) | 0) - ((z / n) | 0);
    return Math.abs(a) + Math.abs(d) === 1;
  };
  let last = -1;
  for (let k = 0; k < 14 + l * 9; k++) {
    const o = [z - 1, z + 1, z - n, z + n].filter((i) => i >= 0 && i < n * n && near(i) && i !== last);
    last = z;
    swap(pick(o));
  }
  if (b.every((v, i) => v === i)) {
    swap(z - 1);
  }
  const T = [...Array(n * n - 1)].map((_, v) => {
    const q = document.createElement('canvas');
    const s = c0.width / n;
    q.width = q.height = s;
    q.getContext('2d').drawImage(c0, (v % n) * s, ((v / n) | 0) * s, s, s, 0, 0, s, s);
    return q;
  });
  const draw = () => {
    const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.i;
    c.replaceChildren(
      ...b.map((v, i) => {
        const e = createElement('button', null, () => tap(i));
        e.dataset.i = i;
        if (v === n * n - 1) {
          e.className = 'hole';
          e.setAttribute('aria-label', 'Empty space');
        } else {
          e.append(T[v]);
          const t = createElement('small', String(v + 1));
          e.append(t);
          e.setAttribute('aria-label', 'Tile ' + (v + 1));
        }
        return e;
      }),
    );
    if (f != null && c.children[f]) {
      c.children[f].focus({
        preventScroll: true,
      });
    }
  };
  const tap = (i) => {
    if (session.openGame !== 'slide') {
      return;
    }
    const zx = z % n;
    const zy = (z / n) | 0;
    const x = i % n;
    const y = (i / n) | 0;
    if (i === z || (x !== zx && y !== zy)) {
      return sound.tone(180, 150, 0.05, 'triangle', 0.07);
    }
    const d = x === zx ? (y > zy ? n : -n) : x > zx ? 1 : -1;
    while (z !== i) {
      swap(z + d);
    }
    mv++;
    sound.tone(300, 360, 0.05, 'triangle', 0.1);
    draw();
    if (b.every((v, i) => v === i)) {
      setGameMood('yay');
      setTimeout(
        () => session.openGame === 'slide' && winGame('slide', 'What a portrait! Done in ' + mv + ' moves.'),
        600,
      );
    }
  };
  setGameMessage('Tap a tile in line with the gap to slide it. Numbers show the order.');
  draw();
  setGameBody(c);
}
