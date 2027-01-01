import { sound } from '../audio/sound-effects.js';
import { extensible } from '../core/extensible.js';
import { byId } from '../core/helpers.js';
import { showHome } from '../game/scenes.js';
import { openGames } from '../games/arcade.js';
import { currentPlaceKey, isTrip, visitPlace } from '../house/travel.js';
import { savedGame } from '../save/game-save.js';
import { session } from '../state/session.js';
import { createElement } from './hud.js';
import { closeAll, setMenu, setTool } from './toolbar.js';

export /* coin guide: amounts match the earn() calls above */
const WAYS_TO_EARN = [
  [
    24,
    'Solve puzzles and games',
    'Sixteen games, from quick to seriously tricky, with levels that keep growing. The first win of each pays double every day, and six different wins pay 60 more.',
    'games',
  ],
  [
    2,
    'Clean up after potty time',
    'Tap what they left outside to scoop it. Scooping the litter box pays too.',
    'potty',
  ],
  [3, 'Tidy the toy basket', 'Tap the basket and ask your pet to put the toys away.', 'explore'],
  [5, 'Give a bath', 'Cover your pet in soap, tap Rinse, then rub off every bubble.', 'wash'],
  [
    3,
    'Play ball',
    'Tap Ball or Yarn, then tap the floor to throw it. You’re paid when they finish playing.',
    'play',
  ],
  [10, 'Come back tomorrow', 'Your pets save you a little something every new day you visit.', null],
  [2, 'Do a trick', 'Pick a trick. You’re paid each time your pet gets it right.', 'trick'],
  [3, 'Play treat cups', 'In Explore, watch the cups move and pick the one hiding the treat.', 'explore'],
  [
    3,
    'Run the jump course',
    'In the garden, tap Jump! at each fence. One coin for every fence cleared.',
    'yard',
  ],
  [
    4,
    'Follow a woodland trail',
    'On a day trip to the woods, watch where your pet looks and pick that way. All three right finds a treasure.',
    'woods',
  ],
  [2, 'Go for a swim', 'On a day trip to the beach. Dogs only: cats have views on this.', 'beach'],
  [
    1,
    'Sniff the news',
    'At the dog park, check the hydrant. The balance log in the woods pays 1 too.',
    'park',
  ],
  [2, 'Dig in the garden', 'In Explore outside. Finding a new treasure pays 4 instead.', 'yard'],
  [2, 'Do something together', 'Pick an activity for two pets. Pays again after 12 seconds.', 'pals'],
  [1, 'Stroke your pet', 'Keep rubbing them gently. One coin about every 9 seconds.', 'pet'],
  [
    1,
    'Feather and bubbles',
    'Move the feather near your pet, or blow bubbles. One coin when they leap.',
    'wand',
  ],
  [1, 'Brush the coat', 'In Care, tap Brush and stroke. One coin about every 12 seconds.', 'brush'],
  [1, 'Feed or give water', 'One coin after a meal or drink, up to once a minute.', 'food'],
];

export let earnPanelOpener = null;

export const openEarn = extensible(function () {
  earnPanelOpener = document.activeElement;
  byId('eN').textContent =
    'You have ' +
    savedGame.coins +
    (savedGame.coins === 1 ? ' coin' : ' coins') +
    '. Here’s what each activity pays:';
  byId('eL').replaceChildren(
    ...WAYS_TO_EARN.map(([n, t, d, k]) => {
      const li = createElement('li');
      const b = createElement('b', '+' + n);
      const w = createElement('div');
      const g = createElement('button', 'Go', () => {
        closeEarn();
        sound.init();
        sound.pop();
        if (session.mode !== 'play') {
          closeAll();
          showHome();
        }
        if (k === 'games') {
          openGames();
        } else if (k === 'wand') {
          setMenu('play');
          setTool('wand');
        } else if (k === 'brush') {
          setMenu('wash');
          setTool('brush');
        } else if (k === 'yard') {
          if (currentPlaceKey() !== 'yard') {
            visitPlace('yard');
          }
          setMenu('explore');
        } else if (isTrip(k)) {
          if (currentPlaceKey() !== k) {
            visitPlace(k);
          }
          setMenu('explore');
        } else {
          setMenu(k);
        }
      });
      g.setAttribute('aria-label', 'Go: ' + t);
      w.append(createElement('strong', t), createElement('span', d));
      if (!k) {
        g.hidden = true;
      }
      li.append(b, w, g);
      return li;
    }),
  );
  byId('earn').hidden = false;
  byId('eX').focus();
});

export function closeEarn() {
  byId('earn').hidden = true;
  if (earnPanelOpener) {
    earnPanelOpener.focus();
  }
}
