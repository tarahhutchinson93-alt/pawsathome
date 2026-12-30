/**
 * Care
 */
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { extensible } from '../../core/extensible.js';
import { clamp, vec3 } from '../../core/helpers.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { fillBowl } from '../../game/spawning.js';
import { bowlMesh, spotAtBowl } from '../../house/bowls.js';
import { showBowls } from '../behavior/decisions.js';
import { discoverFavorite } from '../personality/nature.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { stopPetScript } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';
import { session } from '../../state/session.js';
import { updateHud } from '../../ui/hud.js';

/** Meals for the bowl: name, price, food, joy, color. Treats are given by hand now, see config/treats.js. */
export const FOODS = [
  ['Crunchy kibble', 0, 30, 2, '#b3713c'],
  ['Salmon dinner', 5, 55, 10, '#f08f74'],
  Object.assign(['Biscuit treat', 2, 12, 14, '#e8b765'], { isTreat: true }),
];

export function feedPet(i) {
  const pet = session.selectedPet;
  const f = FOODS[i];
  if (!pet || pet.activity === 'bath') {
    return;
  }
  stopPetScript(pet);
  if (pet.activity === 'eat' || pet.busy > clock.now) {
    return say(pet.data.name + ' is still busy with the last one.');
  }
  if (pet.data.food > 97) {
    return say(pet.data.name + ' is full up. Maybe a game instead?');
  }
  if (savedGame.coins < f[1]) {
    return say('That costs ' + f[1] + ' coins. Tap Earn at the top to see how to get more.');
  }
  savedGame.coins -= f[1];
  updateHud();
  pet.busy = clock.now + 11;
  fillBowl('food', 1, f[4]);
  if (!i) {
    savedGame.bf = 100;
  }
  if (pet.data.fav.food === i) {
    setTimeout(() => discoverFavorite(pet, 'food', f[0].toLowerCase()), 5200);
  }
  sound.pop();
  say('Dinner time, ' + pet.data.name + '!');
  eatFromBowl(
    pet,
    props.bowls.F,
    () => {
      changeNeed(pet, 'food', f[2]);
      changeNeed(pet, 'joy', f[3]);
      if (!i) {
        savedGame.bf -= 22;
      }
      fillBowl('food', savedGame.bf / 100, FOODS[0][4]);
      say(
        i
          ? pet.data.name + ' licked the bowl clean.'
          : pet.data.name + ' ate up. There’s some left for anyone who gets hungry.',
      );
    },
    (t) => i && fillBowl('food', t),
    () => sound.crunch(),
  );
}

export const drinkWater = extensible(function () {
  const pet = session.selectedPet;
  if (pet) {
    stopPetScript(pet);
  }
  if (!pet || pet.activity === 'bath' || pet.activity === 'eat' || pet.busy > clock.now) {
    return;
  }
  if (pet.data.water > 97) {
    return say(pet.data.name + ' isn’t thirsty right now.');
  }
  pet.busy = clock.now + 11;
  savedGame.bw = 100;
  fillBowl('water', 1);
  sound.splash();
  say('Fresh water for ' + pet.data.name + '.');
  eatFromBowl(
    pet,
    props.bowls.W,
    () => {
      changeNeed(pet, 'water', 60);
      savedGame.bw -= 14;
      showBowls();
      say('Much better.');
    },
    () => {},
    () => {
      sound.splash();
      emitParticles('drop', pet.headPos().add(vec3(0, -0.2, 0.1)), 1, {
        z: 0.08,
        g: 3,
      });
    },
  );
});

export function eatFromBowl(pet, b, done, prog, bite, quiet) {
  const reach = (pet.model.hc[2] + pet.model.hs * 0.9) * pet.root.scale.x;
  const { x, z, angle } = spotAtBowl(b === bowlMesh('food') ? 'food' : 'water', reach);
  const stepBack = 0.32;
  pet.go(x - Math.sin(angle) * stepBack, z - Math.cos(angle) * stepBack, !quiet, () => {
    pet.go(x, z, false, () => {
      pet.wantYaw = angle;
      pet.nudge(x, z, 0.45);
      pet.activity = 'eat';
      pet.pose = 'eat';
      pet.t = 3.4;
      pet.bite = 0;
      pet.onEat = (dt) => {
        prog(clamp(pet.t / 3.4, 0, 1));
        pet.bite -= dt;
        if (pet.bite < 0) {
          pet.bite = 0.24;
          bite();
        }
        if (pet.t <= 0) {
          pet.onEat = null;
          pet.busy = 0;
          done();
          pet.delight = quiet ? 0.3 : 1;
          if (!quiet) {
            emitParticles('heart', pet.headPos(), 4);
            sound.voice(pet);
            pet.wantYaw = angle;
            earnCoins(REWARDS.eat.coins, 'eat' + pet.data.id, REWARDS.eat.cooldownSeconds);
          }
          pet.set('idle', {
            pose: pet.model.cat ? 'groom' : 'sit',
            t: 3,
          });
          saveGame();
          updateHud();
        }
      };
    });
  });
}
