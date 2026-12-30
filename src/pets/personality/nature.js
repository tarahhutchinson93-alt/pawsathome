/**
 * Who they are
 */
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { currentPlaceKey } from '../../house/travel.js';
import { BREEDS } from '../breeds/base-breeds.js';
import { hashNoise } from '../breeds/mixed-breeds.js';
import { nextBirthdayAge } from '../growth/birthdays.js';
import { stageForAge } from '../growth/life-stages.js';
import { ensurePersonality } from './personas.js';
import { saveGame, savedGame } from '../../save/game-save.js';

export const TOY_NAMES = {
  ball: 'the ball',
  yarn: 'the yarn',
  disc: 'the frisbee',
  duck: 'the squeaky duck',
  jingle: 'the jingle ball',
  wand: 'the feather',
  mouse: 'the wind-up mouse',
  bub: 'bubbles',
  dot: 'the light dot',
};

export function ensureNature(d) {
  const c = BREEDS[d.breed].k === 'cat';
  const h = (i) =>
    hashNoise(
      i,
      (d.id || 'x').charCodeAt((d.id || 'x').length - 1),
      (d.id || 'x').charCodeAt(Math.max(0, (d.id || 'x').length - 3)) + i * 3,
    );
  d.per = d.per || {
    lazy: h(1),
    play: h(2),
    social: h(3),
    bold: h(4),
  };
  d.fav = d.fav || {
    toy: (c
      ? ['yarn', 'jingle', 'wand', 'mouse', 'dot', 'bub']
      : ['ball', 'disc', 'duck', 'bub', 'wand', 'ball'])[(h(5) * 6) | 0],
    food: (h(6) * 3) | 0,
    spot: (c ? ['tower', 'perch', 'box', 'sofa', 'bed'] : ['sofa', 'bed', 'fire', 'chair', 'bed'])[
      (h(7) * 5) | 0
    ],
  };
  d.found = d.found || {};
  d.energy = d.energy ?? 80;
  d.age = d.age ?? 3;
  d.loc = d.loc || 'living';
  d.stg = d.stg ?? stageForAge(d.age);
  d.nb = d.nb || nextBirthdayAge(d.age);
  return ensurePersonality(d);
}

export function writeDiary(t) {
  savedGame.log.unshift([Date.now(), t]);
  if (savedGame.log.length > 40) {
    savedGame.log.length = 40;
  }
}

export function discoverFavorite(pet, k, what) {
  if (pet.data.found[k]) {
    return;
  }
  pet.data.found[k] = 1;
  pet.delight = 1;
  changeNeed(pet, 'joy', 10);
  emitParticles('heart', pet.headPos(), 6);
  if (pet.loc === currentPlaceKey()) {
    say('You found out something: ' + pet.data.name + ' loves ' + what + ' best!');
  }
  writeDiary(pet.data.name + '’s favorite is ' + what + '.');
  saveGame();
}
