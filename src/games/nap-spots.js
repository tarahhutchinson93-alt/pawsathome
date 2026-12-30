import { sound } from '../audio/sound-effects.js';
import { setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { buttonBar, createNapSpots, hintButton } from './brain-teasers.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';
import { svgIcon } from '../ui/icons.js';

export function napSpots(l) {
  const n = [5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 8][l] || 9;
  let m = null;
  for (let q = n; !m; q = Math.max(5, q - 1)) {
    m = createNapSpots(q);
  }
  const N = m.sol.length;
  const st = Array(N * N).fill(0);
  const K = [
    '#f6b7a8',
    '#a9d3ea',
    '#c3e0a4',
    '#f7dc8f',
    '#cdbcf0',
    '#f3c08a',
    '#9fdcc9',
    '#e9b3d3',
    '#d3c7b4',
  ];
  const g = createElement('div');
  g.className = 'gbrd';
  g.style.gridTemplateColumns = 'repeat(' + N + ',1fr)';
  const CAT = svgIcon(
    '<path d="M5 20V9l1-5 4 3h4l4-3 1 5v11z"/><path d="M9.500 13h.010M14.500 13h.010M10.500 16.500q1.500 1 3 0"/>',
  );
  const bad = () => {
    const c = [];
    st.forEach((v, i) => v === 2 && c.push(i));
    const b = new Set();
    for (const i of c) {
      for (const j of c) {
        if (i < j) {
          const x = Math.abs((i % N) - (j % N));
          const y = Math.abs(((i / N) | 0) - ((j / N) | 0));
          if (!x || !y || (x < 2 && y < 2) || m.G[i] === m.G[j]) {
            b.add(i);
            b.add(j);
          }
        }
      }
    }
    return [c, b];
  };
  const draw = () => {
    const [c, b] = bad();
    [...g.children].forEach((e, i) => {
      e.innerHTML = st[i] === 2 ? CAT : st[i] === 1 ? '<i>×</i>' : '';
      e.classList.toggle('bad', b.has(i));
      e.setAttribute(
        'aria-label',
        'Row ' +
          (((i / N) | 0) + 1) +
          ', column ' +
          ((i % N) + 1) +
          ', blanket ' +
          (m.G[i] + 1) +
          (st[i] === 2 ? ', cat' : st[i] === 1 ? ', crossed out' : ''),
      );
    });
    setGameMessage(
      b.size
        ? 'Those cats are too close, or share a row, column or blanket.'
        : c.length + ' of ' + N + ' cats napping. Tap once to cross out, twice for a cat.',
    );
    if (c.length === N && !b.size) {
      setTimeout(() => session.openGame === 'naps' && winGame('naps', 'Everyone is fast asleep.'), 650);
    }
  };
  m.G.forEach((k, i) => {
    const b = createElement('button', null, () => {
      st[i] = (st[i] + 1) % 3;
      sound.tone(st[i] === 2 ? 620 : 380, st[i] === 2 ? 760 : 360, 0.06, 'triangle', 0.1);
      if (st[i] === 2) {
        setGameMood(bad()[1].size ? 'oops' : 'yay');
      }
      draw();
    });
    b.style.background = K[k];
    const x = i % N;
    const y = (i / N) | 0;
    const e = (X, Y) => X < 0 || Y < 0 || X >= N || Y >= N || m.G[X + Y * N] !== k;
    const L = '#5b4636';
    b.style.boxShadow =
      [
        [0, -1, '0 2px'],
        [1, 0, '-2px 0'],
        [0, 1, '0 -2px'],
        [-1, 0, '2px 0'],
      ]
        .filter(([a, c]) => e(x + a, y + c))
        .map((q) => 'inset ' + q[2] + ' 0 ' + L)
        .join(',') || 'none';
    g.append(b);
  });
  setGameBody(
    g,
    buttonBar(
      hintButton(() => {
        const r = m.sol.findIndex((c, r) => st[r * N + c] !== 2);
        if (r < 0) {
          return false;
        }
        for (let c = 0; c < N; c++) {
          st[r * N + c] = c === m.sol[r] ? 2 : 1;
        }
        draw();
      }),
      createElement('button', 'Clear', () => {
        st.fill(0);
        sound.pop();
        draw();
      }),
    ),
  );
  draw();
}
