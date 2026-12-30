import { sound } from '../audio/sound-effects.js';
import { pick } from '../core/helpers.js';
import { loseGame, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { MYSTERY_CASES, buttonBar, createMystery, hintButton } from './brain-teasers.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';

export function whoDidIt(l) {
  const m = createMystery(l);
  const X = new Set();
  let shown = 0;
  let lives = 2;
  let over = false;
  const cl = createElement('ol');
  const g = createElement('div');
  cl.className = 'clue';
  g.className = 'sus';
  const CC = {
    red: '#d9433a',
    blue: '#4a8fc8',
    green: '#4f9a57',
    yellow: '#e0a81c',
  };
  setGameMessage(
    pick(MYSTERY_CASES) + (m.liar ? ' Careful: exactly one clue is wrong!' : ' Every clue is true.'),
  );
  const left = () => m.P.filter((p) => !X.has(p));
  const draw = () => {
    g.replaceChildren(
      ...m.P.map((p) => {
        const b = createElement(
          'button',
          null,
          () => {
            if (over) {
              return;
            }
            if (X.has(p)) {
              X.delete(p);
            } else {
              X.add(p);
            }
            sound.tone(380, 340, 0.05, 'triangle', 0.1);
            draw();
          },
          X.has(p),
        );
        b.innerHTML = '<strong></strong><span></span>';
        b.firstChild.textContent = p.name;
        b.lastChild.textContent = [p.size, p.coat, p.ears, p.tail].join(', ');
        const c = createElement('em', p.col + ' collar');
        c.style.background = CC[p.col];
        b.append(c);
        b.setAttribute(
          'aria-label',
          p.name +
            ': ' +
            [p.size, p.coat, p.ears, p.tail, p.col + ' collar'].join(', ') +
            (X.has(p) ? ', ruled out' : ''),
        );
        return b;
      }),
    );
    const q = left();
    ac.disabled = q.length !== 1;
    ac.textContent = q.length === 1 ? 'Accuse ' + q[0].name : 'Rule out until one is left';
    sn.hidden = shown >= m.C.length;
    sn.textContent = 'Sniff for a clue (' + shown + ' of ' + m.C.length + ')';
  };
  const sn = createElement('button', '', () => {
    if (over || shown >= m.C.length) {
      return;
    }
    setGameMood('sniff');
    sound.tone(260, 300, 0.08, 'triangle', 0.08);
    cl.append(createElement('li', m.C[shown++].t));
    draw();
    if (shown === m.C.length) {
      setGameMessage(
        m.liar
          ? 'That’s every clue, and exactly one of them is wrong. Tap a suspect to rule them out.'
          : 'That’s every clue. Tap a suspect to rule them out.',
      );
    }
  });
  const ac = createElement('button', '', () => {
    const q = left();
    if (q.length !== 1 || over) {
      return;
    }
    if (q[0] === m.w) {
      over = true;
      setGameMood('yay');
      setTimeout(
        () =>
          session.openGame === 'mystery' &&
          winGame(
            'mystery',
            'It was ' + m.w.name + '! Case closed. ' + session.selectedPet.data.name + ' gets the credit.',
          ),
        500,
      );
    } else {
      lives--;
      setGameMood('oops');
      sound.tone(220, 150, 0.2, 'triangle', 0.12);
      if (!lives) {
        over = true;
        setTimeout(
          () =>
            session.openGame === 'mystery' &&
            loseGame('mystery', 'Wrong again. It was ' + m.w.name + ' all along.'),
          700,
        );
      } else {
        setGameMessage(q[0].name + ' has an alibi. One more try, so check the clues.');
      }
    }
  });
  setGameBody(
    buttonBar(sn),
    cl,
    g,
    buttonBar(
      ac,
      hintButton(() => {
        const q = left().filter((p) => p !== m.w);
        if (!q.length || over) {
          return false;
        }
        X.add(pick(q));
        X.delete(m.w);
        draw();
      }),
    ),
  );
  draw();
}
