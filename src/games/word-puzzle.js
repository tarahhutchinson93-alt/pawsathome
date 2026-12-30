import { sound } from '../audio/sound-effects.js';
import { pick } from '../core/helpers.js';
import { loseGame, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { FIVE_LETTER_WORDS, buttonBar, hintButton } from './brain-teasers.js';
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';

export function wordPuzzle(l) {
  const n = l < 4 ? 5 : l < 10 ? 6 : 7;
  const max = l < 8 ? 6 : 5;
  const ws = FIVE_LETTER_WORDS.filter((w) => w.length === n);
  const ans = pick(ws);
  const st = {};
  let cur = '';
  let r = 0;
  let over = false;
  const g = createElement('div');
  g.className = 'wgrid';
  g.style.gridTemplateColumns = 'repeat(' + n + ',1fr)';
  for (let i = 0; i < n * max; i++) {
    g.append(createElement('span'));
  }
  const kb = createElement('div');
  kb.className = 'wkb';
  const put1 = () => {
    for (let i = 0; i < n; i++) {
      g.children[r * n + i].textContent = cur[i] || '';
    }
  };
  const key = (k) => {
    if (over) {
      return;
    }
    if (k === 'DEL') {
      cur = cur.slice(0, -1);
    } else if (k === 'ENTER') {
      if (cur.length < n) {
        setGameMessage('It needs ' + n + ' letters.');
        return;
      }
      const c = [...ans];
      const o = Array(n).fill('no');
      [...cur].forEach((x, i) => {
        if (x === ans[i]) {
          o[i] = 'yes';
          c[i] = 0;
        }
      });
      [...cur].forEach((x, i) => {
        if (o[i] === 'no') {
          const j = c.indexOf(x);
          if (j >= 0) {
            o[i] = 'mid';
            c[j] = 0;
          }
        }
      });
      [...cur].forEach((x, i) => {
        const e = g.children[r * n + i];
        e.className = o[i];
        e.setAttribute(
          'aria-label',
          x + (o[i] === 'yes' ? ', right spot' : o[i] === 'mid' ? ', wrong spot' : ', not in the word'),
        );
        if (st[x] !== 'yes' && !(st[x] === 'mid' && o[i] === 'no')) {
          st[x] = o[i];
        }
      });
      for (const b of kb.querySelectorAll('button')) {
        if (st[b.dataset.k]) {
          b.className = st[b.dataset.k];
        }
      }
      r++;
      const win = cur === ans;
      setGameMood(win || o.filter((v) => v === 'yes').length > 1 ? 'yay' : 'oops');
      sound.tone(win ? 600 : 360, win ? 800 : 340, 0.1, 'triangle', 0.12);
      cur = '';
      if (win) {
        over = true;
        setTimeout(() => session.openGame === 'word' && winGame('word', ans + '! Got it in ' + r + '.'), 700);
      } else if (r >= max) {
        over = true;
        setTimeout(
          () => session.openGame === 'word' && loseGame('word', 'So close. The word was ' + ans + '.'),
          700,
        );
      } else {
        setGameMessage(max - r + ' guesses left.');
      }
      return;
    } else if (cur.length < n) {
      cur += k;
    }
    put1();
  };
  for (const row of ['QWERTYUIOP', 'ASDFGHJKL', '+ZXCVBNM-']) {
    const d = createElement('div');
    for (const c of row) {
      const k = c === '+' ? 'ENTER' : c === '-' ? 'DEL' : c;
      const b = createElement('button', k === 'ENTER' ? 'Enter' : k === 'DEL' ? 'Del' : c, () => {
        sound.tone(420, 440, 0.03, 'triangle', 0.06);
        key(k);
      });
      b.dataset.k = k;
      d.append(b);
    }
    kb.append(d);
  }
  const kd = (e) => {
    if (session.openGame !== 'word' || e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }
    const t = e.key.length === 1 ? e.key.toUpperCase() : '';
    if (t >= 'A' && t <= 'Z') {
      key(t);
      e.preventDefault();
    } else if (e.key === 'Backspace') {
      key('DEL');
    } else if (
      e.key === 'Enter' &&
      !(
        document.activeElement &&
        document.activeElement.tagName === 'BUTTON' &&
        document.activeElement.className !== ''
      )
    ) {
      key('ENTER');
    }
  };
  addEventListener('keydown', kd);
  puzzle.state = {
    end() {
      removeEventListener('keydown', kd);
    },
  };
  const kn = new Set();
  setGameBody(
    g,
    kb,
    buttonBar(
      hintButton(() => {
        const i = [...Array(n).keys()].find((i) => !kn.has(i));
        if (i == null || kn.size >= n - 2 || over) {
          return false;
        }
        kn.add(i);
        setGameMessage('Letter ' + (i + 1) + ' is ' + ans[i] + '.');
      }),
    ),
  );
  setGameMessage('A ' + n + '-letter pet word. Green: right spot. Orange: in the word, wrong spot.');
}
