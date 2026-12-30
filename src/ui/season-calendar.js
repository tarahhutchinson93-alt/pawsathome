/**
 * The calendar
 */
import { sound } from '../audio/sound-effects.js';
import { byId } from '../core/helpers.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { SEASON_BLURBS, SEASON_ICONS, SEASON_NAMES, SEASON_SPEEDS, applySeason } from '../seasons/seasons.js';
import { createElement } from './hud.js';
import { svgIcon } from './icons.js';

export function openSeasonCalendar() {
  const D = byId('seaD');
  const s = savedGame.sea;
  const h = SEASON_SPEEDS[s.sp];
  const n = SEASON_NAMES[(s.i + 1) % 4];
  D.hidden = false;
  byId('seaT').textContent = SEASON_NAMES[s.i];
  byId('seaB').textContent = SEASON_BLURBS[s.i];
  byId('seaP').style.width = (h[1] ? Math.max(3, s.t * 100) : 0) + '%';
  const m = Math.max(1, Math.ceil((1 - s.t) * h[1] * 60));
  byId('seaN').textContent = h[1]
    ? n + ' arrives after about ' + m + (m === 1 ? ' more minute' : ' more minutes') + ' of play.'
    : 'It stays ' + SEASON_NAMES[s.i].toLowerCase() + ' until you change it.';
  byId('seaJ').replaceChildren(
    ...SEASON_NAMES.map((q, i) => {
      const b = createElement(
        'button',
        null,
        () => {
          if (i === s.i) {
            return;
          }
          s.i = i;
          s.t = 0;
          sound.init();
          sound.pop();
          D.hidden = true;
          applySeason();
        },
        i === s.i,
      );
      b.innerHTML = svgIcon(SEASON_ICONS[i]);
      b.append(createElement('span', q));
      b.id = 'sj' + i;
      return b;
    }),
  );
  byId('seaS').replaceChildren(
    ...Object.entries(SEASON_SPEEDS).map(([k, [q]]) => {
      const b = createElement(
        'button',
        q,
        () => {
          s.sp = k;
          sound.pop();
          saveGame();
          openSeasonCalendar();
          byId('ss-' + k).focus();
        },
        s.sp === k,
      );
      b.id = 'ss-' + k;
      return b;
    }),
  );
  byId('seaM').textContent = {
    off: 'No changes until you pick a new season.',
    slow: 'A season lasts about an hour of play, or two days away.',
    normal:
      'A season lasts about half an hour of play, or a day away. A whole year is one birthday when pets grow normally.',
    fast: 'A season lasts about 12 minutes of play, or half a day away.',
  }[s.sp];
}
