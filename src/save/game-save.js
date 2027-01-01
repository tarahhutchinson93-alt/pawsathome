/**
 * Save
 */
import { MAX_HOURS_AWAY, MILLISECONDS_PER_HOUR } from '../config/saving.js';
import { extensible } from '../core/extensible.js';
import { clamp } from '../core/helpers.js';
import { HALF_PI } from '../core/units.js';
import { pets } from '../game/session.js';
import { defaultHome, fitToRoom } from '../house/room-builder.js';
import { PREVIOUS_ROOM_SIZES, ROOMS, ROOM_SIZES } from '../house/room-styles.js';
import { BREEDS } from '../pets/breeds/base-breeds.js';
import { growOffline } from '../pets/growth/birthdays.js';
import { GROWTH_SPEEDS } from '../pets/growth/life-stages.js';
import { ensureNature } from '../pets/personality/nature.js';
import { advanceSeasonOffline } from '../seasons/seasons.js';
import { saveState } from '../state/save-state.js';

export const SAVE_KEY = 'paws-at-home-v1';

export const savedGame = {
  v: 1,
  t: 0,
  coins: 60,
  pets: [],
  owned: [],
  sel: 0,
  snd: true,
  bond: {},
  finds: [],
  art: [],
  designs: [],
  looks: [],
  homes: {},
  store: {},
  log: [],
  grow: 'normal',
  bf: 70,
  bw: 80,
  day: '',
  hv: 2,
  lz: 0,
  sea: null,
  gm: {},
  gd: null,
  gh: 0,
  hk: 0,
  lit: 0,
  cnt: {},
  stk: {},
  dg: null,
  mus: 1,
  yd: {},
  fm: {},
  bowlSpots: {},
  zoo: {},
  crafts: [],
  friends: {},
  care: {},
};

export const isValidSave = (o) =>
  o && o.v === 1 && Array.isArray(o.pets) && o.pets.every((p) => BREEDS[p.breed]);

export const loadSave = extensible(function (o) {
  for (const k in savedGame) {
    if (o[k] !== undefined) {
      savedGame[k] = JSON.parse(JSON.stringify(o[k]));
    }
  }
  const h0 = savedGame.t ? Math.max(0, (Date.now() - savedGame.t) / MILLISECONDS_PER_HOUR) : 0;
  const h = clamp(h0, 0, MAX_HOURS_AWAY);
  saveState.isReplaced = h0;
  if (!savedGame.homes || typeof savedGame.homes !== 'object') {
    savedGame.homes = {};
  }
  for (const k in savedGame.homes) {
    const m = savedGame.homes[k];
    if (!ROOMS[k] || !m || !Array.isArray(m.it)) {
      delete savedGame.homes[k];
    }
  }
  savedGame.homes.living = savedGame.homes.living || defaultHome('living');
  if ((o.hv | 0) < 2 && o.homes) {
    for (const k in savedGame.homes) {
      const m = savedGame.homes[k];
      if (!o.homes[k]) {
        continue;
      }
      const z = m.sz | 0;
      m.it.forEach((a) => fitToRoom(a, PREVIOUS_ROOM_SIZES[z], ROOM_SIZES[z].slice(1)));
      if (k === 'living') {
        for (const a of [
          ['bed', 3.1, -1.1, 0, 1],
          ['chair', -5.7, -0.9, 0.95, 0],
          ['cushion', -2.6, 1.7, 0, 0],
        ]) {
          if (a[0] !== 'chair' || !m.it.some((q) => q[0] === 'chair')) {
            m.it.push(a);
          }
        }
      }
    }
  }
  savedGame.hv = 2;
  for (const k of ['store', 'cnt', 'stk', 'yd', 'fm']) {
    if (!savedGame[k] || typeof savedGame[k] !== 'object') {
      savedGame[k] = {};
    }
  }
  if (!GROWTH_SPEEDS[savedGame.grow]) {
    savedGame.grow = 'normal';
  }
  savedGame.bf = clamp(+savedGame.bf || 0, 0, 100);
  savedGame.bw = clamp(+savedGame.bw || 0, 0, 100);
  for (const p of savedGame.pets) {
    p.age = +p.age || 3;
    ensureNature(p);
    growOffline(p, Math.min(h0, 720));
    p.wear = p.wear || {};
    p.tr = p.tr || {};
    if (BREEDS[p.breed].k === 'cat') {
      for (const [a, b] of [
        ['paw', 'five'],
        ['beg', 'tall'],
        ['speak', 'meow'],
        ['roll', 'flop'],
        ['jump', 'pounce'],
        ['spin', 'boop'],
        ['lie', 'knead'],
      ]) {
        if (p.tr[a] != null) {
          p.tr[b] = Math.max(p.tr[b] || 0, p.tr[a]);
          delete p.tr[a];
        }
      }
    }
    for (const [k, r] of [
      ['food', 5],
      ['water', 6],
      ['clean', 2],
      ['joy', 3],
    ]) {
      p[k] = clamp(+p[k] - h * r || 22, 22, 100);
    }
    while (p.food < 55 && savedGame.bf >= 22) {
      p.food = Math.min(100, p.food + 38);
      savedGame.bf -= 22;
    }
    while (p.water < 55 && savedGame.bw >= 14) {
      p.water = Math.min(100, p.water + 46);
      savedGame.bw -= 14;
    }
  }
  advanceSeasonOffline(Math.min(h0, 2400));
  for (const k of ['gm', 'zoo', 'friends']) {
    if (!savedGame[k] || typeof savedGame[k] !== 'object') {
      savedGame[k] = {};
    }
  }
  savedGame.lit = clamp(savedGame.lit | 0, 0, 3);
  for (const p of savedGame.pets) {
    p.potty = Math.max(55, +(p.potty ?? 80) || 0);
  }
  if (
    savedGame.pets.some((p) => BREEDS[p.breed].k === 'cat') &&
    !savedGame.homes.living.it.some((a) => a[0] === 'litter')
  ) {
    const z = ROOM_SIZES[savedGame.homes.living.sz | 0] || ROOM_SIZES[0];
    savedGame.homes.living.it.push(['litter', -z[1] + 0.95, 1.55, HALF_PI, 0]);
  }
  savedGame.coins = +savedGame.coins || 0;
  for (const k of ['designs', 'looks', 'art', 'log', 'crafts']) {
    if (!Array.isArray(savedGame[k])) {
      savedGame[k] = [];
    }
  }
  savedGame.finds = Array.isArray(savedGame.finds) ? savedGame.finds : [];
  savedGame.bond = savedGame.bond && typeof savedGame.bond === 'object' ? savedGame.bond : {};
  savedGame.sel = clamp(savedGame.sel | 0, 0, Math.max(0, savedGame.pets.length - 1));
});

export const saveGame = extensible(function () {
  for (const p of pets) {
    p.data.loc = p.loc;
  }
  savedGame.t = Date.now();
  saveState.isDirty = true;
  saveState.isTouched = true;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(savedGame));
  } catch (e) {}
});
