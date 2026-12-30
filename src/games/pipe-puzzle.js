import { sound } from '../audio/sound-effects.js';
import { pick } from '../core/helpers.js';
import { chance } from '../core/units.js';
import { GRID_DIRECTIONS, setGameBody, setGameMessage, shuffle, winGame } from './arcade.js';
import { buttonBar, hintButton } from './brain-teasers.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';

export function pipePuzzle(l) {
  const n = Math.min(8, 4 + ((l + 1) >> 1));
  const L = Array(n * n).fill(0);
  const src = (n >> 1) * n + (n >> 1);
  const st = [src];
  const seen = new Set(st);
  while (st.length) {
    const j = chance(0.7) ? st.length - 1 : (Math.random() * st.length) | 0;
    const c = st[j];
    const o = [];
    GRID_DIRECTIONS.forEach(([a, b], k) => {
      const x = (c % n) + a;
      const y = ((c / n) | 0) + b;
      if (x >= 0 && y >= 0 && x < n && y < n && !seen.has(x + y * n)) {
        o.push([x + y * n, k]);
      }
    });
    if (!o.length || [1, 2, 4, 8].filter((b) => L[c] & b).length > 2) {
      st.splice(j, 1);
      if (!st.length && seen.size < n * n) {
        for (const q of seen) {
          for (const [a, b] of GRID_DIRECTIONS) {
            const x = (q % n) + a;
            const y = ((q / n) | 0) + b;
            if (x >= 0 && y >= 0 && x < n && y < n && !seen.has(x + y * n)) {
              st.push(q);
              break;
            }
          }
        }
        if ([...st].every((q) => [1, 2, 4, 8].filter((b) => L[q] & b).length > 2) && st.length) {
          const q = st[0];
          GRID_DIRECTIONS.some(([a, b], k) => {
            const x = (q % n) + a;
            const y = ((q / n) | 0) + b;
            if (x >= 0 && y >= 0 && x < n && y < n && !seen.has(x + y * n)) {
              L[q] |= 1 << k;
              L[x + y * n] |= 1 << ((k + 2) % 4);
              seen.add(x + y * n);
              st.push(x + y * n);
              return true;
            }
          });
        }
      }
      continue;
    }
    const [q, k] = pick(o);
    L[c] |= 1 << k;
    L[q] |= 1 << ((k + 2) % 4);
    seen.add(q);
    st.push(q);
  }
  const T = [...L];
  const rot = (v) => ((v << 1) | (v >> 3)) & 15;
  const A = L.map(() => 0);
  for (let i = 0; i < n * n; i++) {
    const r = (1 + Math.random() * 3) | 0;
    for (let q = 0; q < r; q++) {
      L[i] = rot(L[i]);
    }
    A[i] = 0;
  }
  const F = [...L];
  let mv = 0;
  let over = false;
  const lock = new Set();
  const g = createElement('div');
  g.className = 'gbrd pi';
  g.style.gridTemplateColumns = 'repeat(' + n + ',1fr)';
  const flow = () => {
    const s = new Set([src]);
    const q = [src];
    while (q.length) {
      const c = q.pop();
      GRID_DIRECTIONS.forEach(([a, b], k) => {
        if (!(L[c] & (1 << k))) {
          return;
        }
        const x = (c % n) + a;
        const y = ((c / n) | 0) + b;
        const j = x + y * n;
        if (x < 0 || y < 0 || x >= n || y >= n || s.has(j) || !(L[j] & (1 << ((k + 2) % 4)))) {
          return;
        }
        s.add(j);
        q.push(j);
      });
    }
    return s;
  };
  const draw = () => {
    const s = flow();
    [...g.children].forEach((e, i) => {
      const on = s.has(i);
      const v = e.firstChild;
      v.style.transform = 'rotate(' + A[i] * 90 + 'deg)';
      v.style.color = on ? '#3d9fc4' : '#b9a68a';
      e.classList.toggle('lk', lock.has(i));
      e.setAttribute(
        'aria-label',
        'Pipe ' + (i + 1) + (on ? ', has water' : ', dry') + (i === src ? ', the tap' : ''),
      );
    });
    setGameMessage(s.size + ' of ' + n * n + ' pipes have water. Tap a pipe to turn it.');
    if (s.size === n * n && !over) {
      over = true;
      sound.splash();
      setTimeout(
        () =>
          session.openGame === 'pipes' &&
          winGame('pipes', 'Water everywhere it should be, in ' + mv + ' turns.'),
        700,
      );
    }
  };
  F.forEach((v, i) => {
    const b = createElement('button', null, () => {
      if (over || lock.has(i)) {
        return;
      }
      L[i] = rot(L[i]);
      A[i]++;
      mv++;
      sound.tone(300, 340, 0.05, 'triangle', 0.1);
      draw();
    });
    const one = [1, 2, 4, 8].includes(v);
    let d = '';
    [
      [12, 0],
      [24, 12],
      [12, 24],
      [0, 12],
    ].forEach(([x, y], k) => {
      if (v & (1 << k)) {
        d += 'M12 12L' + x + ' ' + y;
      }
    });
    b.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      d +
      '" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="butt"/><circle cx="12" cy="12" r="' +
      (one ? 6.5 : 3) +
      '" fill="currentColor"/>' +
      (one && i !== src ? '<circle cx="12" cy="12" r="3.200" fill="#fff7e6"/>' : '') +
      (i === src
        ? '<circle cx="12" cy="12" r="8" fill="#e0564c"/><path d="M12 7.500s3 3.500 3 5.500a3 3 0 0 1-6 0c0-2 3-5.500 3-5.500z" fill="#fff"/>'
        : '') +
      '</svg>';
    g.append(b);
  });
  setGameBody(
    g,
    buttonBar(
      hintButton(() => {
        const c = [...Array(n * n).keys()].filter((i) => L[i] !== T[i] && !lock.has(i));
        if (!c.length || over) {
          return false;
        }
        for (const i of shuffle(c).slice(0, Math.max(1, n >> 1))) {
          while (L[i] !== T[i]) {
            L[i] = rot(L[i]);
            A[i]++;
          }
          lock.add(i);
        }
        draw();
      }),
    ),
  );
  draw();
}
