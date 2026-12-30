import { sound } from '../audio/sound-effects.js';
import { pick } from '../core/helpers.js';
import { loseGame, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { buttonBar, createSweep, hintButton } from './brain-teasers.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';
import { svgIcon } from '../ui/icons.js';

export function hiddenBones(l) {
  const w = Math.min(9, 7 + ((l / 3) | 0));
  const h = Math.min(10, 7 + ((l / 2) | 0));
  const m = Math.round(w * h * Math.min(0.2, 0.12 + l * 0.007));
  const s0 = (h >> 1) * w + (w >> 1);
  const B = createSweep(w, h, m, s0);
  const mines = B.M.size;
  const op = new Set();
  const fl = new Set();
  let flag = false;
  let lives = 2;
  let over = false;
  const NC = ['', '#2f7fb0', '#3d8a4e', '#c4472f', '#6a4bb0', '#8a5a1f', '#1f7f7a', '#333', '#666'];
  const g = createElement('div');
  g.className = 'gbrd sw';
  g.style.gridTemplateColumns = 'repeat(' + w + ',1fr)';
  const FLAG = svgIcon('<path d="M7 21V4l10 4-10 4"/>');
  const DROP = svgIcon('<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>');
  const open = (i) => {
    const q = [i];
    while (q.length) {
      const c = q.pop();
      if (op.has(c) || B.M.has(c)) {
        continue;
      }
      op.add(c);
      fl.delete(c);
      if (!B.num(c)) {
        q.push(...B.nb(c));
      }
    }
  };
  const draw = () => {
    [...g.children].forEach((e, i) => {
      const o = op.has(i);
      const k = o && !B.M.has(i) ? B.num(i) : 0;
      e.className = o ? (B.M.has(i) ? 'o wet' : 'o') : '';
      e.innerHTML = o
        ? B.M.has(i)
          ? DROP
          : k
            ? '<b style="color:' + NC[k] + '">' + k + '</b>'
            : ''
        : fl.has(i)
          ? FLAG
          : '';
      e.setAttribute(
        'aria-label',
        'Row ' +
          (((i / w) | 0) + 1) +
          ', column ' +
          ((i % w) + 1) +
          (o ? (B.M.has(i) ? ', sprinkler' : ', ' + k) : fl.has(i) ? ', flagged' : ', covered'),
      );
    });
    setGameMessage(
      mines -
        fl.size -
        [...op].filter((i) => B.M.has(i)).length +
        ' sprinklers left to flag · ' +
        lives +
        (lives === 1 ? ' heart' : ' hearts'),
    );
  };
  const done = () => {
    if ([...op].filter((i) => !B.M.has(i)).length === w * h - mines) {
      over = true;
      setTimeout(
        () =>
          session.openGame === 'sweep' &&
          winGame('sweep', 'Every safe spot dug, and nobody got soaked' + (lives < 2 ? ' twice' : '') + '.'),
        500,
      );
    }
  };
  const tap = (i) => {
    if (over) {
      return;
    }
    if (flag && !op.has(i)) {
      if (fl.has(i)) {
        fl.delete(i);
      } else {
        fl.add(i);
      }
      sound.tone(500, 600, 0.05, 'triangle', 0.1);
      return draw();
    }
    if (fl.has(i)) {
      return;
    }
    if (op.has(i)) {
      const a = B.nb(i);
      if (!B.M.has(i) && a.filter((j) => fl.has(j) || (op.has(j) && B.M.has(j))).length === B.num(i)) {
        for (const j of a) {
          if (!op.has(j) && !fl.has(j) && !over) {
            hit(j);
          }
        }
      }
    } else {
      hit(i);
    }
    draw();
    done();
  };
  const hit = (i) => {
    if (B.M.has(i)) {
      op.add(i);
      lives--;
      sound.splash();
      session.selectedPet.shake2 = 0.6;
      setGameMood('oops');
      if (!lives) {
        over = true;
        setTimeout(
          () =>
            session.openGame === 'sweep' &&
            loseGame('sweep', 'Soaked twice! Time for a towel and a fresh patch.'),
          700,
        );
      }
    } else {
      open(i);
      sound.tone(240, 170, 0.06, 'triangle', 0.12);
    }
  };
  for (let i = 0; i < w * h; i++) {
    const b = createElement('button', null, () => tap(i));
    b.oncontextmenu = (e) => {
      e.preventDefault();
      if (!op.has(i)) {
        if (fl.has(i)) {
          fl.delete(i);
        } else {
          fl.add(i);
        }
        draw();
      }
    };
    g.append(b);
  }
  open(s0);
  const fb = createElement(
    'button',
    'Flag',
    () => {
      flag = !flag;
      fb.setAttribute('aria-pressed', flag);
      sound.pop();
    },
    false,
  );
  setGameBody(
    g,
    buttonBar(
      fb,
      hintButton(() => {
        const c = [...Array(w * h).keys()].filter((i) => !op.has(i) && !B.M.has(i));
        const e = c.filter((i) => B.nb(i).some((j) => op.has(j)));
        if (!c.length || over) {
          return false;
        }
        open(pick(e.length ? e : c));
        draw();
        done();
      }),
    ),
  );
  draw();
}
