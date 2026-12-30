/**
 * Coming home
 */
import { sound } from '../audio/sound-effects.js';
import { byId, pick, randomBetween } from '../core/helpers.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d } from '../engine/renderer.js';
import { changeNeed, pets } from './session.js';
import { petsHere } from '../house/travel.js';
import { startIdle } from '../pets/behavior/decisions.js';
import { birthdayName } from '../pets/growth/birthdays.js';
import { roamTo } from '../pets/movement/personal-space.js';
import { writeDiary } from '../pets/personality/nature.js';
import { NATURAL_PAIR_SCENES } from '../pets/social/meetings.js';
import { PAIR_MENU, PAIR_SCENES, isPetFree } from '../pets/social/together.js';
import { savedGame } from '../save/game-save.js';
import { newSeasonNotice } from '../seasons/seasons.js';
import { createElement, updateHud } from '../ui/hud.js';

export function updateDailyVisit() {
  const t = new Date();
  const k = t.getFullYear() + '-' + t.getMonth() + '-' + t.getDate();
  if (savedGame.day === k) {
    return false;
  }
  savedGame.day = k;
  return true;
}

export function welcomeHome(hrs) {
  const inD = petsHere();
  const gift = updateDailyVisit();
  if (hrs > 0.35 && pets.length) {
    const L = [];
    const ev = [
      (p) =>
        p.data.name +
        (p.data.per.lazy > 0.5 ? ' slept for most of it.' : ' waited by the window for a while.'),
      (pet) =>
        pet.model.cat
          ? pet.data.name + ' knocked something over and won’t say what.'
          : pet.data.name + ' carried one of your socks around.',
      (p) => p.data.name + ' found the sunniest spot and guarded it.',
      (p) =>
        pets.length > 1
          ? p.data.name +
            ' and ' +
            pick(pets.filter((q) => q !== p)).data.name +
            ' played, then napped in a heap.'
          : p.data.name + ' practised looking adorable.',
    ];
    const ps = [...pets].sort(() => Math.random() - 0.5).slice(0, 3);
    ps.forEach((p, i) => {
      const t = ev[(i + ((Math.random() * 4) | 0)) % 4](p);
      if (!L.includes(t)) {
        L.push(t);
      }
    });
    if (newSeasonNotice) {
      L.unshift(newSeasonNotice + ' arrived.');
    }
    for (const p of pets) {
      changeNeed(p, 'energy', 40);
      if (p.data.due) {
        L.unshift('It’s ' + p.data.name + '’s ' + birthdayName(p.data) + '! Time for a party.');
      }
    }
    L.slice(0, 3).forEach(writeDiary);
    byId('hL').replaceChildren(...L.slice(0, 5).map((t) => createElement('li', t)));
    byId('hG').textContent = gift ? 'They saved you 10 coins for coming back today.' : '';
    byId('hello').hidden = false;
    byId('hB').focus();
  }
  if (gift) {
    savedGame.coins += 10;
    updateHud();
  }
  for (const p of inD) {
    if (p.model.cat) {
      p.t = randomBetween(3, 1);
      setTimeout(
        () => {
          if (isPetFree(p)) {
            roamTo(p, randomBetween(1, -1), 1.3, false, (other) => {
              startIdle(other, 'sit', 5);
              other.lookAt = camera3d.position;
              other.glanceTimer = 5;
              other.wantYaw = 0;
              other.slowBlink();
              sound.trill();
            });
          }
        },
        randomBetween(2500, 900),
      );
    } else {
      roamTo(p, randomBetween(1.1, -1.1), 1.9, true, (other) => {
        other.wantYaw = 0;
        other.lookAt = camera3d.position;
        other.glanceTimer = 5;
        other.delight = 1;
        other.wiggleTimer = 1.6;
        other.hop(0.25);
        other.open();
        sound.voice(other);
        emitParticles('heart', other.headPos(), 3);
        startIdle(other, 'stand', 3);
      });
    }
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Object.assign(PAIR_SCENES, NATURAL_PAIR_SCENES);
  PAIR_MENU.splice(5, 0, ['ambush', 'Sneak attack'], ['share', 'Share a bone']);
}
