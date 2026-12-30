/**
 * The chore list
 */
import * as THREE from 'three';
import { feedAnimals } from './feed-animals.js';
import { pickApples } from './pick-apples.js';
import { shooCrows } from './shoo-crows.js';
import { walkDucklings } from './walk-ducklings.js';
import { ACTIVITIES, startActivity } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { byId, smoothstep, vec3 } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { bigEye, softBody } from '../../creatures/soft-body.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { cylinder, group, sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { earnCoins } from '../../game/coins.js';
import { toast } from '../../game/daily-goals.js';
import { visitPlace } from '../../house/travel.js';
import { OUTINGS } from '../../outings/destinations.js';
import { FARM_GIFTS, farmGift } from '../../outings/farm.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { session } from '../../state/session.js';
import { createElement, updateHud } from '../../ui/hud.js';
import { ICONS, svgIcon } from '../../ui/icons.js';
import { coneModel } from '../../wardrobe/hats.js';

export const CHORES = {
  fherd: ['Bring in the sheep', 'Call the turns and herd the flock home'],
  eggs: ['Find the eggs', 'Follow the sniffs to the warm nest'],
  cart: ['Deliver the pumpkins', 'Pull, or ride, the pumpkin cart'],
  mice: ['Barn mouse patrol', 'Pounce the moment a mouse peeks out'],
  feed: ['Feed the animals', 'Remember who gets which breakfast'],
  apples: ['Catch the apples', 'Stand where the shadow falls'],
  dlings: ['Round up the ducklings', 'Lead the whole line home to the pond'],
  crows: ['Shoo the crows', 'Get to the right row before they eat it'],
};

export const farmProgress = () => {
  const f = savedGame.fm || (savedGame.fm = {});
  if (!Array.isArray(f.l) || f.l.length !== 4 || !f.l.every((k) => CHORES[k])) {
    newChores();
  }
  f.x = f.x || {};
  f.n = f.n | 0;
  return f;
};

export function newChores() {
  const f = savedGame.fm || (savedGame.fm = {});
  const old = f.l || [];
  const K = Object.keys(CHORES)
    .sort(() => Math.random() - 0.5)
    .sort((a, b) => old.includes(a) - old.includes(b));
  f.l = K.slice(0, 4);
  if (!f.n && !old.length) {
    f.l = ['feed', 'fherd', 'dlings', 'apples'];
  }
  f.x = {};
}

export function choreDone(k) {
  if (session.outingKey !== 'farm' || session.place !== 'yard') {
    return;
  }
  const f = farmProgress();
  if (!f.l.includes(k) || f.x[k]) {
    return;
  }
  f.x[k] = 1;
  const n = f.l.filter((q) => f.x[q]).length;
  saveGame();
  setTimeout(() => {
    if (n < 4) {
      toast('Chore done: ' + CHORES[k][0].toLowerCase() + '. ' + n + ' of 4');
      return;
    }
    const g = FARM_GIFTS[f.n];
    f.n++;
    savedGame.coins += 25;
    updateHud();
    sound.yay();
    if (g && OUTINGS.farm.g) {
      farmGift(OUTINGS.farm.g, f.n - 1);
      emitParticles('star', vec3(session.selectedPet ? session.selectedPet.pos.x : 0, 1, 0), 10);
    }
    toast(
      g
        ? 'All 4 chores done! +25 coins, and the farm now has ' + g + '.'
        : 'All 4 chores done! +25 coins. The farm has never looked better.',
    );
    newChores();
    saveGame();
  }, 1500);
}

export function openChores() {
  const f = farmProgress();
  const n = f.l.filter((k) => f.x[k]).length;
  const L = byId('choL');
  byId('choN').textContent =
    (n
      ? n + ' of 4 done. '
      : 'Four jobs for you and ' +
        (session.selectedPet ? session.selectedPet.data.name : 'your pet') +
        '. ') +
    (FARM_GIFTS[f.n]
      ? 'Finish them all for 25 coins and ' + FARM_GIFTS[f.n] + '.'
      : 'Finish them all for 25 coins.');
  L.replaceChildren(
    ...f.l.map((k) => {
      const li = createElement('li');
      const w = createElement('div');
      const d = f.x[k];
      const b = createElement('button', d ? 'Done' : 'Go', () => {
        byId('chores').hidden = true;
        sound.pop();
        startActivity(k);
      });
      b.disabled = !!d;
      w.append(createElement('strong', CHORES[k][0]), createElement('span', CHORES[k][1]));
      li.append(w, b);
      return li;
    }),
  );
  byId('chores').hidden = false;
  byId('choX').focus();
}

export let hasSeenChores = false;

export const crowModel = () => {
  const G = new THREE.Group();
  const b = new THREE.Group();
  const K = '#3a3a48';
  b.add(
    softBody(
      'crow',
      [
        {
          e: [
            [0, 0.13, -0.01],
            [0.065, 0.06, 0.09],
          ],
        },
        {
          e: [
            [0, 0.215, 0.06],
            [0.05, 0.048, 0.05],
          ],
        },
        {
          c: [[0, 0.12, -0.08], [0, 0.1, -0.18], 0.03, 0.016],
        },
      ],
      (p, n) => [K, '#5a5a72', smoothstep(0.4, 1, n.y)],
      {
        h: 0.0125,
        k: 0.02,
        f: 0.008,
      },
    ),
  );
  const k = coneModel(0.018, 0.06, matte('#f0a83c'), 0, 0.21, 0.125, 10);
  k.rotation.x = 1.6;
  b.add(k);
  bigEye(b, 0.013, 0.036, 0.225, 0.09, {
    t: 0.6,
  });
  const w = [];
  for (const s of [-1, 1]) {
    const q = new THREE.Group();
    q.add(sphere(1, matte('#2f2f3c'), s * 0.07, 0, -0.02, 0.085, 0.012, 0.06, 12));
    q.position.set(s * 0.045, 0.155, 0);
    b.add(q);
    w.push(q);
  }
  G.add(b);
  for (const s of [-1, 1]) {
    G.add(cylinder(0.005, 0.005, 0.07, matte('#e0953a'), s * 0.022, 0.035, 0, 5));
  }
  G.userData.wg = w;
  return G;
};

export const treatMaterials = {
  hay: () =>
    group(
      ...[0, 1, 2, 3, 4].map((i) => {
        const c = cylinder(0.008, 0.008, 0.24, matte('#e2bd62'), 0, (i - 2) * 0.012, (i % 2) * 0.012, 5);
        c.rotation.z = HALF_PI + (i - 2) * 0.16;
        return c;
      }),
    ),
  corn: () => {
    const c = sphere(0.04, fabric('#f6cf45'), 0, 0, 0, 2.4, 1, 1, 14);
    return group(c, sphere(0.03, matte('#7fb45a'), -0.08, 0, 0, 1.4, 1, 1, 8));
  },
  apples: () =>
    group(
      sphere(0.055, matte('#e0453a'), 0, 0, 0, 1, 0.95, 1, 14),
      cylinder(0.005, 0.005, 0.04, matte('#6a4630'), 0, 0.06, 0, 5),
    ),
  carrots: () => {
    const c = coneModel(0.03, 0.17, matte('#f08a3c'), 0, 0, 0, 10);
    c.rotation.z = HALF_PI;
    return group(c, sphere(0.028, matte('#6fae52'), 0.1, 0, 0, 1.6, 0.8, 0.8, 8));
  },
};

export const TREAT_NAMES = {
  hay: 'Hay',
  corn: 'Corn',
  apples: 'Apples',
  carrots: 'Carrots',
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  earnCoins.extend(
    (base) =>
      function (n, k, cd = 0) {
        choreDone(k);
        return base(n, k, cd);
      },
  );
  byId('choX').innerHTML = svgIcon(ICONS.x);
  byId('choX').onclick = () => (byId('chores').hidden = true);
  byId('chores').onclick = (e) => {
    if (e.target === byId('chores')) {
      byId('chores').hidden = true;
    }
  };
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      byId('chores').hidden = true;
    }
  });
  visitPlace.extend(
    (base) =>
      function (k) {
        base(k);
        if (k === 'farm' && session.outingKey === 'farm' && session.place === 'yard' && !hasSeenChores) {
          hasSeenChores = true;
          setTimeout(() => {
            if (
              session.outingKey === 'farm' &&
              session.place === 'yard' &&
              session.mode === 'play' &&
              !window.__still
            ) {
              openChores();
            }
          }, 2300);
        }
      },
  );
  Object.assign(ACTIVITIES, {
    *chores(p) {
      openChores();
      yield seconds(0.1);
    },
    /* breakfast: hear the orders once, then remember them */ feed: feedAnimals,
    /* apples: read the shadow, get underneath */ apples: pickApples,
    /* ducklings: find all five, then lead the parade to the pond */ dlings: walkDucklings,
    /* crows: get to the row in time */ crows: shooCrows,
  });
}
