/**
 * Something small to look forward to: three little things a day, and a scrapbook that fills up
 */
import { sound } from '../audio/sound-effects.js';
import { byId, pick } from '../core/helpers.js';
import { chance } from '../core/units.js';
import { earnCoins, earnCooldowns } from './coins.js';
import { showHome } from './scenes.js';
import { pets } from './session.js';
import { openGames } from '../games/arcade.js';
import { openDecor } from '../house/decorating.js';
import { currentPlaceKey, isTrip, visitPlace } from '../house/travel.js';
import { useItem } from '../pets/behavior/furniture-use.js';
import { updateSelfDirected } from '../pets/behavior/natural-choices.js';
import { NAMED_MIXES } from '../pets/breeds/designer-breeds.js';
import { hashNoise } from '../pets/breeds/mixed-breeds.js';
import { breedList } from '../pets/breeds/more-breeds.js';
import { drinkWater } from '../pets/care/daily-care.js';
import { careOf } from '../pets/care/special-needs.js';
import { throwParty } from '../pets/growth/birthdays.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { clock } from '../state/clock.js';
import { session } from '../state/session.js';
import { taps } from '../state/taps.js';
import { adoptPet } from '../ui/adoption.js';
import { toggleItem } from '../ui/closet.js';
import { closeEarn, openEarn } from '../ui/earn-panel.js';
import { createElement, updateHud } from '../ui/hud.js';
import { ICONS, svgIcon } from '../ui/icons.js';
import { openMap } from '../ui/map-screen.js';
import { closeAll, setMenu, setTool } from '../ui/toolbar.js';

export const GOALS = [
  ['pt', 6, 'Stroke your pets 6 times', 'pet'],
  ['ball', 2, 'Play ball twice', 'play'],
  ['tr', 3, 'Get 3 tricks right', 'trick'],
  ['bath', 1, 'Give someone a bath', 'wash'],
  ['br', 3, 'Brush a coat until it shines', 'brush'],
  ['pal', 2, 'Do two things together', 'pals', 2],
  ['gm', 1, 'Win any puzzle or game', 'games'],
  ['use', 4, 'Use 4 pieces of furniture', 'explore'],
  ['trip', 1, 'Go on a day trip', 'map'],
  ['w', 4, 'Get 4 leaps with the feather or bubbles', 'wand'],
  ['wear', 1, 'Try on something new', 'closet'],
  ['cup', 1, 'Win at treat cups', 'explore'],
  ['course', 1, 'Run the jump course', 'yard'],
  ['dig', 1, 'Dig something up in the garden', 'yard'],
  ['meet', 1, 'Introduce a pet to something new', 'decor'],
  ['water', 1, 'Pour fresh water', 'food'],
  ['eat', 2, 'Serve two meals', 'food'],
  ['pot', 1, 'Take a potty break', 'potty'],
];
export const STICKERS = [
  ['pt', 25, 'Soft hands', 'Stroke your pets 25 times', 'pet'],
  ['pt', 150, 'Expert cuddler', 'Stroke your pets 150 times', 'pet'],
  ['tr', 10, 'Good listener', 'Get 10 tricks right', 'trick'],
  ['tr', 75, 'Star student', 'Get 75 tricks right', 'trick'],
  ['sign', 10, 'Fluent hands', 'Get 10 hand or touch signals right with a deaf pet', 'trick'],
  ['ball', 10, 'Again! Again!', 'Finish 10 games of ball', 'play'],
  ['ball', 60, 'Pro arm', 'Finish 60 games of ball', 'play'],
  ['bath', 3, 'Squeaky clean', 'Give 3 baths', 'wash'],
  ['bath', 15, 'Bubble boss', 'Give 15 baths', 'wash'],
  ['br', 30, 'Salon day', 'Brush 30 times', 'wash'],
  ['pal', 10, 'Matchmaker', 'Do 10 things together', 'pals'],
  ['pal', 60, 'One big family', 'Do 60 things together', 'pals'],
  ['gm', 5, 'Sharp mind', 'Win 5 puzzles or games', 'play'],
  ['gm', 40, 'Big brain', 'Win 40 puzzles or games', 'play'],
  ['use', 20, 'Lived-in home', 'Use furniture 20 times', 'home'],
  ['use', 150, 'Worn-in cushions', 'Use furniture 150 times', 'home'],
  ['meet', 5, 'What’s this?', 'Meet 5 new pieces of furniture', 'home'],
  ['meet', 15, 'Interior inspector', 'Meet 15 new pieces of furniture', 'home'],
  ['trip', 3, 'Day tripper', 'Go on 3 day trips', 'explore'],
  ['trip', 20, 'Well-traveled paws', 'Go on 20 day trips', 'explore'],
  ['dig', 5, 'Treasure hunter', 'Dig up 5 things', 'tree'],
  ['wear', 10, 'Dressed up', 'Try on 10 outfits', 'closet'],
  ['wear', 50, 'Fashion week', 'Try on 50 outfits', 'closet'],
  ['calm', 3, 'Safe harbor', 'Comfort a frightened pet 3 times', 'pet'],
  ['trust', 1, 'Trust fall', 'Win the full trust of a fearful pet', 'pet'],
  ['quirk', 4, 'You noticed', 'Discover 4 quirks', 'pet'],
  ['bday', 1, 'Make a wish', 'Throw a birthday party', 'food'],
  ['adopt', 2, 'Two is company', 'Bring home 2 pets', 'home'],
  ['adopt', 4, 'Full house', 'Bring home 4 pets', 'home'],
  ['care', 1, 'Room in the heart', 'Bring home a pet with special needs', 'pet'],
  ['mixed', 1, 'One of a kind', 'Bring home a mixed breed', 'pet'],
  ['days', 7, 'A week of mornings', 'Visit on 7 different days', 'home'],
  ['days', 30, 'Part of the family', 'Visit on 30 different days', 'home'],
  ['goal', 10, 'Little things', 'Finish 10 daily little things', 'trick'],
  ['goal', 60, 'Every little thing', 'Finish 60 daily little things', 'trick'],
  ['cup', 5, 'Never blinked', 'Win at treat cups 5 times', 'explore'],
];
export const EARN_GOAL_KEYS = (k) =>
  /^pt/.test(k)
    ? 'pt'
    : /^br/.test(k)
      ? 'br'
      : /^eat/.test(k)
        ? 'eat'
        : /^w[^a]/.test(k) && k !== 'wear'
          ? 'w'
          : /^qk/.test(k)
            ? 'quirk'
            : k === 'digO' || k === 'digs'
              ? 'dig'
              : k === 'cr'
                ? 'course'
                : k === 'gift'
                  ? null
                  : k;

export const todayKey = () => {
  const t = new Date();
  return t.getFullYear() + '-' + t.getMonth() + '-' + t.getDate();
};

export function goalsToday() {
  if (!savedGame.dg || savedGame.dg.d !== todayKey()) {
    const L = GOALS.map((g, i) => i).filter((i) => GOALS[i][4] !== 2 || savedGame.pets.length > 1);
    const t = new Date();
    const r = (n) => hashNoise(t.getDate() * 7 + n, t.getMonth() + 3, t.getFullYear() % 97);
    const G = [];
    let n = 0;
    while (G.length < 3 && n < 60) {
      const i = L[(r(n++) * L.length) | 0];
      if (!G.includes(i)) {
        G.push(i);
      }
    }
    savedGame.dg = {
      d: todayKey(),
      g: G.map((i) => [GOALS[i][0], 0, 0]),
    };
    if (savedGame.pets.length) {
      completeGoal('days');
    }
  }
  return savedGame.dg.g;
}

export function completeGoal(k, n = 1) {
  if (!k || !savedGame.cnt) {
    return;
  }
  savedGame.cnt[k] = (savedGame.cnt[k] || 0) + n;
  if (k !== 'days' && k !== 'goal') {
    for (const g of goalsToday()) {
      if (g[0] === k && !g[2]) {
        const G = GOALS.find((q) => q[0] === k);
        g[1] += n;
        if (g[1] >= G[1]) {
          g[2] = 1;
          setTimeout(() => {
            savedGame.coins += 15;
            updateHud();
            sound.yay();
            const all = savedGame.dg.g.every((q) => q[2]);
            if (all) {
              savedGame.coins += 30;
              updateHud();
            }
            toast(
              'Little thing done: ' +
                G[2].toLowerCase().replace(/^(\w)/, (c) => c.toUpperCase()) +
                '. +' +
                (all ? 45 : 15) +
                ' coins' +
                (all ? ', all three finished!' : ''),
            );
            completeGoal('goal');
            saveGame();
          }, 900);
        }
      }
    }
  }
  for (const s of STICKERS) {
    if (s[0] === k && savedGame.cnt[k] >= s[1] && !savedGame.stk[s[2]]) {
      savedGame.stk[s[2]] = Date.now();
      setTimeout(() => {
        savedGame.coins += 10;
        updateHud();
        sound.yay();
        toast('New sticker for the scrapbook: ' + s[2] + '. +10 coins');
        saveGame();
      }, 1800);
    }
  }
}

export let toastTimer = 0;

export function toast(t) {
  const e = byId('toast');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => e.classList.remove('on'), 4200);
}
/* listen in on what already happens in the game */

export function goToGoal(k) {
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
  } else if (k === 'map') {
    openMap();
  } else if (k === 'decor') {
    openDecor();
  } else {
    setMenu(k);
  }
}

export function drawToday() {
  const L = goalsToday();
  byId('tdL').replaceChildren(
    ...L.map(([k, c, d]) => {
      const G = GOALS.find((q) => q[0] === k);
      const li = createElement('li');
      const w = createElement('div');
      const b = createElement('b', d ? '' : '+15');
      const g = createElement('button', 'Go', () => {
        closeEarn();
        sound.init();
        sound.pop();
        goToGoal(G[3]);
      });
      if (d) {
        b.innerHTML = svgIcon('<path d="M5 12.500l4.500 4.500L19 7.500"/>');
      }
      w.append(
        createElement('strong', G[2]),
        createElement('span', d ? 'Done for today' : Math.min(c, G[1]) + ' of ' + G[1]),
      );
      g.setAttribute('aria-label', 'Go: ' + G[2]);
      if (d) {
        g.hidden = true;
        li.className = 'dn';
      }
      li.append(b, w, g);
      return li;
    }),
  );
  byId('bookN').textContent =
    'Scrapbook · ' + STICKERS.filter((s) => savedGame.stk[s[2]]).length + ' of ' + STICKERS.length;
}

export function openBook() {
  closeEarn();
  const n = STICKERS.filter((s) => savedGame.stk[s[2]]).length;
  byId('bkN').textContent = n
    ? n + ' of ' + STICKERS.length + ' stickers so far. Tap one to see what it’s for.'
    : 'Stickers turn up here as you and your pets do things together.';
  byId('bkG').replaceChildren(
    ...STICKERS.map((s, i) => {
      const on = savedGame.stk[s[2]];
      const c = Math.min(savedGame.cnt[s[0]] || 0, s[1]);
      const b = createElement(
        'button',
        null,
        () => {
          sound.pop();
          byId('bkI').textContent =
            s[2] +
            ': ' +
            s[3].toLowerCase() +
            '. ' +
            (on
              ? 'Earned ' +
                new Date(on).toLocaleDateString(undefined, {
                  month: 'long',
                  day: 'numeric',
                }) +
                '.'
              : c + ' of ' + s[1] + ' so far.');
          for (const q of byId('bkG').children) {
            q.setAttribute('aria-pressed', q === b);
          }
        },
        false,
      );
      const d = createElement('i');
      d.innerHTML = svgIcon(ICONS[s[4]] || ICONS.pet);
      d.style.setProperty('--k', ['#ef8a5f', '#5fa9c0', '#e07a9a', '#7fae6a', '#8e79cf', '#d9a33a'][i % 6]);
      b.className = on ? 'on' : '';
      b.append(d, createElement('span', s[2]));
      if (!on) {
        const m = createElement('small', c + '/' + s[1]);
        b.append(m);
      }
      return b;
    }),
  );
  byId('bkI').textContent = '';
  byId('book').hidden = false;
  byId('bkX').focus();
}

/** Runs once at start-up, in the order listed in app/features.js. */
function extendUpdateSelfDirected(base) {
  return function (dt) {
    base(dt);
    if (taps.flashTimer > 0) {
      taps.flashTimer -= dt;
      const k = Math.max(0, Math.sin((0.9 - taps.flashTimer) * 7));
      byId('blink').style.opacity = taps.flashTimer > 0 ? k * 0.32 : 0;
      if (taps.flashTimer <= 0) {
        byId('blink').style.opacity = 0;
      }
    }
    for (const pet of pets) {
      if (pet.root.visible) {
        for (const o of pet.worn) {
          const n = o.userData.slot;
          if (n !== 'hat' && n !== 'feet') {
            continue;
          }
          if (o.isSkinnedMesh) {
            continue;
          }
          if (!o.userData.mv) {
            o.userData.mv = (() => {
              const L = [];
              o.traverse((m) => {
                if (m.userData.prop || m.userData.wh || m.userData.glow) {
                  L.push(m);
                }
              });
              return L;
            })();
          }
          for (const m of o.userData.mv) {
            if (m.userData.prop) {
              m.rotation.y += dt * (1.2 + pet.v * 9);
            } else if (m.userData.wh) {
              m.rotation.x += dt * pet.v * 18;
            } else {
              m.material.color.setHSL((clock.now * 0.18 + pet.gaitPhase * 0.12) % 1, 0.85, 0.66);
            }
          }
        }
      }
    }
  };
}

export function setup() {
  /* listen in on what already happens in the game */
  {
    earnCoins.extend(
      (base) =>
        function (n, k, cd = 0) {
          if (!(cd && earnCooldowns[k] > clock.now)) {
            completeGoal(EARN_GOAL_KEYS(k));
            if (k === 'tr' && session.selectedPet && careOf(session.selectedPet.data).deaf) {
              completeGoal('sign');
            }
          }
          return base(n, k, cd);
        },
    );
    useItem.extend(
      (base) =>
        function (pet, it, auto, ...r) {
          if (!auto && pet && !pet.isVisitor) {
            completeGoal('use');
          }
          return base(pet, it, auto, ...r);
        },
    );
    visitPlace.extend(
      (base) =>
        function (k) {
          const was = currentPlaceKey();
          base(k);
          if (currentPlaceKey() !== was && isTrip(k)) {
            completeGoal('trip');
          }
        },
    );
    toggleItem.extend(
      (base) =>
        function (it) {
          const had =
            session.selectedPet.data.wear[it.slot] && session.selectedPet.data.wear[it.slot].id === it.id;
          base(it);
          if (
            !had &&
            session.selectedPet.data.wear[it.slot] &&
            session.selectedPet.data.wear[it.slot].id === it.id
          ) {
            completeGoal('wear');
          }
        },
    );
    adoptPet.extend(
      (base) =>
        function () {
          const n = savedGame.pets.length;
          base();
          if (savedGame.pets.length > n) {
            const d = savedGame.pets[savedGame.pets.length - 1];
            completeGoal('adopt', Math.max(1, savedGame.pets.length - (savedGame.cnt.adopt || 0)));
            if (d.cr) {
              completeGoal('care');
            }
            if (d.breed.startsWith('mix:') || NAMED_MIXES.some((m) => m[0] === d.breed)) {
              completeGoal('mixed');
            }
          }
        },
    );
    drinkWater.extend(
      (base) =>
        function (...a) {
          const r = base(...a);
          completeGoal('water');
          return r;
        },
    );
    throwParty.extend(
      (base) =>
        function (...a) {
          const r = base(...a);
          completeGoal('bday');
          return r;
        },
    );
  }
  {
    openEarn.extend(
      (base) =>
        function () {
          base();
          drawToday();
        },
    );
    byId('coins').onclick = byId('clE').onclick = openEarn;
  }
  byId('bookN').onclick = () => {
    sound.init();
    sound.pop();
    openBook();
  };
  byId('bkX').innerHTML = svgIcon(ICONS.x);
  byId('bkX').onclick = () => (byId('book').hidden = true);
  byId('book').onclick = (e) => {
    if (e.target === byId('book')) {
      byId('book').hidden = true;
    }
  };
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      byId('book').hidden = true;
    }
  });
  /* lights that blink for hello, hats that spin, wheels that roll */
  updateSelfDirected.extend(extendUpdateSelfDirected);
  /* the mixer can surprise you with any two breeds */
  {
    const b = createElement('button', 'Surprise me', () => {
      sound.init();
      sound.pop();
      const L = breedList(chance(0.5) ? 'dog' : 'cat').filter((k) => !NAMED_MIXES.some((m) => m[0] === k));
      const a = pick(L);
      let c = a;
      while (c === a) {
        c = pick(L);
      }
      const f = (s, v) => {
        s.value = v;
        s.onchange();
      };
      f(byId('mA'), a);
      f(byId('mB'), c);
      byId('mS').click();
    });
    b.id = 'mR';
    byId('mS').after(b);
  }
}
