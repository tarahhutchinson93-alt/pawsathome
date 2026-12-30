import { sound } from '../audio/sound-effects.js';
import { byId } from '../core/helpers.js';
import { CARD_PICTURES, loseGame, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { buttonBar, hintButton } from './brain-teasers.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';
import { svgIcon } from '../ui/icons.js';

export function codeBreaker(l) {
  const s = l < 4 ? 4 : 5;
  const k = Math.min(9, 5 + ((l + 1) >> 1));
  const max = l < 3 ? 10 : l < 9 ? 9 : 8;
  const ans = [...Array(s)].map(() => (Math.random() * k) | 0);
  const rows = [];
  let cur = [];
  let over = false;
  const box = createElement('div');
  const pal = createElement('div');
  const now = createElement('div');
  box.className = 'crow';
  pal.className = 'cpal';
  now.className = 'crw now';
  const ic = (i) => {
    const q = createElement('span');
    q.className = 'cic';
    if (i >= 0) {
      q.innerHTML = svgIcon(CARD_PICTURES[i][1]);
      q.style.color = CARD_PICTURES[i][0];
    }
    return q;
  };
  const draw = () => {
    now.replaceChildren(...[...Array(s)].map((_, i) => ic(cur[i] ?? -1)));
    box.replaceChildren(
      ...rows.map(([r, a, b]) => {
        const d = createElement('div');
        d.className = 'crw';
        d.append(...r.map(ic));
        const e = createElement('em');
        e.innerHTML = '<b>' + a + '</b> right, <b>' + b + '</b> nearly';
        d.append(e);
        return d;
      }),
      now,
    );
    box.scrollTop = 9999;
    go.disabled = cur.length < s;
    setGameMessage(max - rows.length + ' tastes left. “Nearly” is a right ingredient in the wrong spot.');
  };
  const go = createElement('button', 'Taste it', () => {
    if (cur.length < s || over) {
      return;
    }
    const a = cur.filter((v, i) => v === ans[i]).length;
    let t = 0;
    for (let i = 0; i < k; i++) {
      t += Math.min(cur.filter((v) => v === i).length, ans.filter((v) => v === i).length);
    }
    rows.push([cur, a, t - a]);
    cur = [];
    sound.crunch();
    setGameMood(a > s / 2 ? 'yay' : 'oops');
    draw();
    if (a === s) {
      over = true;
      setTimeout(
        () =>
          session.openGame === 'code' &&
          winGame(
            'code',
            'That’s the recipe, in ' + rows.length + (rows.length === 1 ? ' taste' : ' tastes') + '!',
          ),
        600,
      );
    } else if (rows.length >= max) {
      over = true;
      now.replaceChildren(...ans.map(ic));
      setTimeout(
        () =>
          session.openGame === 'code' &&
          loseGame('code', 'Out of tastes! The next recipe will be a new one.'),
        1800,
      );
    }
  });
  for (let i = 0; i < k; i++) {
    const b = createElement('button', null, () => {
      if (cur.length < s && !over) {
        cur.push(i);
        sound.pop();
        draw();
      }
    });
    b.append(ic(i));
    b.setAttribute('aria-label', 'Ingredient ' + (i + 1));
    pal.append(b);
  }
  let hn = 0;
  setGameBody(
    box,
    pal,
    buttonBar(
      go,
      createElement('button', 'Undo', () => {
        cur.pop();
        sound.pop();
        draw();
      }),
      hintButton(() => {
        if (hn >= s - 1 || over) {
          return false;
        }
        setGameMessage('Spot ' + (hn + 1) + ' is this one:');
        const q = ic(ans[hn]);
        byId('gmM').append(' ', q);
        hn++;
      }),
    ),
  );
  draw();
}
