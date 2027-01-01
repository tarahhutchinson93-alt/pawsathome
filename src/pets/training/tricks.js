import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { vec3 } from '../../core/helpers.js';
import { chance } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, isNear, say } from '../../game/session.js';
import { callOut, canUseCues } from '../care/cues.js';
import { seniorAmount } from '../growth/life-stages.js';
import { saveGame } from '../../save/game-save.js';
import { stopPetScript } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export const DOG_TRICKS = [
  ['come', 'Come'],
  ['sit', 'Sit'],
  ['lie', 'Lie down'],
  ['paw', 'Shake'],
  ['beg', 'Beg'],
  ['spin', 'Spin'],
  ['roll', 'Roll over'],
  ['jump', 'Jump'],
  ['speak', 'Speak'],
];

export function askForTrick(k) {
  const pet = session.selectedPet;
  if (pet) {
    stopPetScript(pet);
  }
  if (!pet || pet.activity === 'bath' || pet.activity === 'eat' || pet.busy > clock.now) {
    return;
  }
  if (!canUseCues(pet, k)) {
    return;
  }
  pet.activity = 'idle';
  pet.petted = 0;
  sound.pop();
  say(callOut(pet, k));
  const run = () => {
    pet.wantYaw = 0;
    pet.look = pet.lookAt = camera3d.position;
    pet.activity = 'trick';
    pet.pose = 'stand';
    pet.t = 9;
    // called off if they have been asked to do something else in the meantime
    setTimeout(() => pet.activity === 'trick' && performTrick(pet, k), pet.model.cat ? 900 : 380);
  };
  if (isNear(pet, 0.15, 1.45, k === 'come' ? 0.3 : 0.95) && k !== 'come') {
    run();
  } else {
    pet.go(
      0.15,
      k === 'boop' ? 1.75 : 1.45,
      !pet.model.cat,
      k === 'come'
        ? () => {
            pet.activity = 'trick';
            pet.t = 9;
            pet.wantYaw = 0;
            performTrick(pet, k);
          }
        : run,
    );
  }
}

export function performTrick(pet, k) {
  const cat = pet.model.cat;
  const sk = pet.data.tr[k] || 0;
  const n = pet.data.name;
  pet.look = pet.lookAt = camera3d.position;
  if ((k !== 'come' || cat) && Math.random() > (cat ? 0.5 : 0.62) + sk * 0.09) {
    pet.wantYaw = 0;
    pet.data.tr[k] = Math.min(5, sk + 0.15);
    if (cat) {
      const r = Math.random();
      if (r < 0.4) {
        pet.pose = 'groom';
        pet.t = 3.2;
        say(n + ' heard you, and is washing a paw instead.');
      } else if (r < 0.7) {
        pet.pose = 'sit';
        pet.t = 2.4;
        pet.look = pet.lookAt = vec3(-3, 1.2, -1);
        say(n + ' looks away. Not right now, thank you.');
      } else {
        pet.pose = 'stretch';
        pet.t = 2.4;
        say(n + ' has a big stretch instead. Ask again in a moment.');
      }
    } else {
      pet.tilt = 0.4;
      emitParticles('q', pet.headPos().add(vec3(0, 0.3, 0)), 1, {
        z: 0.3,
      });
      pet.t = 1.8;
      pet.pose = 'sit';
      say(n + ' tilts their head. So close! Try once more.');
    }
    return;
  }
  const Q = {
    sit: 'sit',
    lie: 'lie',
    paw: 'shake',
    beg: 'beg',
    come: 'sit',
    speak: 'sit',
    five: 'five',
    tall: 'beg',
    blink: 'sit',
    knead: 'knead',
    boop: 'boop',
    meow: 'sit',
    flop: 'lie',
    roll: 'lie',
    pounce: 'crouch',
  };
  pet.pose = Q[k] || 'stand';
  pet.t = 2.6;
  if (k === 'spin') {
    pet.spinT = 1;
  }
  if (k === 'roll') {
    pet.t = 3.9;
    setTimeout(() => {
      if (pet.activity === 'trick') pet.rolling = true;
    }, 450);
  }
  if (k === 'jump') {
    pet.hop(0.55 * (1 - 0.65 * seniorAmount(pet.data)));
  }
  if (k === 'speak') {
    sound.voice(pet);
    setTimeout(() => sound.voice(pet), 500);
  }
  if (k === 'meow') {
    sound.voice(pet);
  }
  if (k === 'blink') {
    pet.t = 3.4;
    pet.slowBlink();
  }
  if (k === 'knead') {
    pet.t = 4;
    sound.purr();
    setTimeout(() => sound.purr(), 900);
  }
  if (k === 'flop') {
    pet.t = 4;
    setTimeout(() => {
      if (pet.activity === 'trick') {
        pet.sideRollAngle = 1.5;
      }
    }, 400);
  }
  if (k === 'boop') {
    setTimeout(() => {
      emitParticles('heart', pet.headPos().add(vec3(0, 0, 0.25)), 2);
      sound.trill();
    }, 500);
  }
  if (k === 'pounce') {
    pet.wiggleTimer = 0.95;
    setTimeout(() => {
      if (pet.activity === 'trick') {
        pet.pose = 'reach';
        pet.hop(0.32);
        pet.v = 2.2;
        setTimeout(() => {
          pet.pose = 'crouch';
        }, 420);
      }
    }, 950);
  }
  pet.data.tr[k] = Math.min(5, sk + 0.5);
  pet.delight = k === 'blink' ? 0 : cat ? 0.25 : 0.55;
  changeNeed(pet, 'joy', 4);
  pet.praise = k;
  setTimeout(
    () => {
      emitParticles('star', pet.headPos().add(vec3(0, 0.25, 0)), 4);
      sound.yay();
      earnCoins(REWARDS.trick.coins, 'tr');
      if (!cat && k !== 'speak' && chance(0.5)) {
        sound.voice(pet);
      }
      say(
        cat
          ? n + ' did it, and is acting like it was their idea. Give them a stroke.'
          : 'That was perfect! Give ' + n + ' a pat as praise.',
      );
      drawTray();
    },
    k === 'pounce' ? 1500 : k === 'blink' ? 1900 : 900,
  );
  saveGame();
}
