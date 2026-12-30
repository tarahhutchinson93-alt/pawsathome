/**
 * Personalities per: how they decide. k: how fast each need drops. pet: how much stroking pleases them
 */
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { chance } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { pets, say } from '../../game/session.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { petsHere } from '../../house/travel.js';
import { stageNow } from '../behavior/decisions.js';
import { playSolo } from '../behavior/furniture-use.js';
import { hashNoise } from '../breeds/mixed-breeds.js';
import { deafCue } from '../care/cues.js';
import { careOf } from '../care/special-needs.js';
import { seniorAmount } from '../growth/life-stages.js';
import { writeDiary } from './nature.js';
import { quirks } from './quirks.js';
import { isPetFree } from '../social/together.js';
import { stopPetScript } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export const PERSONALITIES = {
  loving: {
    n: 'Loving',
    d: 'wants to be wherever you are',
    need: 'Extra cuddles. Joy drops faster when they feel ignored.',
    per: {
      social: 0.93,
      bold: 0.6,
    },
    k: {
      joy: 1.7,
    },
    pet: 1.35,
  },
  brave: {
    n: 'Brave',
    d: 'first to check out every strange noise',
    need: 'Plenty of exercise, and a big appetite to feed.',
    per: {
      bold: 0.97,
      play: 0.65,
    },
    k: {
      energy: 0.8,
      food: 1.25,
    },
    pet: 1,
  },
  fearful: {
    n: 'Fearful',
    d: 'startles easily and trusts slowly',
    need: 'Slow strokes, somewhere to hide and patience. Trust grows the kinder you are.',
    per: {
      bold: 0.06,
      social: 0.4,
      play: 0.4,
    },
    k: {
      joy: 1.25,
      potty: 1.35,
    },
    pet: 0.8,
  },
  mischief: {
    n: 'Mischievous',
    d: 'is up to something, always',
    need: 'Toys and games, or they will find their own fun. Gets dirty fast.',
    per: {
      play: 0.92,
      bold: 0.76,
    },
    k: {
      joy: 1.35,
      clean: 1.6,
    },
    pet: 1,
  },
  playful: {
    n: 'Playful',
    d: 'thinks everything is a game',
    need: 'Lots of play, and more food to fuel it.',
    per: {
      play: 0.98,
      lazy: 0.1,
      social: 0.75,
    },
    k: {
      joy: 1.4,
      food: 1.25,
      energy: 0.85,
    },
    pet: 1,
  },
  sleepy: {
    n: 'Sleepyhead',
    d: 'would like five more minutes',
    need: 'Naps in comfy places. Tires quickly, eats less.',
    per: {
      lazy: 0.96,
      play: 0.2,
    },
    k: {
      energy: 1.7,
      food: 0.8,
    },
    pet: 1.1,
  },
  curious: {
    n: 'Curious',
    d: 'has to sniff it, whatever it is',
    need: 'New places and things to explore. Trips cheer them up most.',
    per: {
      bold: 0.72,
      play: 0.6,
      lazy: 0.2,
    },
    k: {
      clean: 1.35,
      joy: 1.15,
    },
    pet: 1,
  },
  proud: {
    n: 'Independent',
    d: 'offers affection on their own terms',
    need: 'Space, short strokes and a good high seat. Keeps very clean.',
    per: {
      social: 0.1,
      bold: 0.7,
    },
    k: {
      joy: 0.7,
      clean: 0.65,
    },
    pet: 0.75,
  },
  foodie: {
    n: 'Foodie',
    d: 'heard the cupboard open',
    need: 'Meals on time. Gets hungry nearly twice as fast.',
    per: {
      lazy: 0.6,
      social: 0.7,
    },
    k: {
      food: 1.85,
      potty: 1.2,
    },
    pet: 1,
  },
  chatty: {
    n: 'Talkative',
    d: 'has a lot to tell you',
    need: 'Someone to talk to. Stroke them when they chat and they answer.',
    per: {
      social: 0.88,
      bold: 0.65,
    },
    k: {
      joy: 1.3,
      water: 1.35,
    },
    pet: 1.1,
  },
  gentle: {
    n: 'Gentle',
    d: 'is soft with everyone, even the vase',
    need: 'Calm company. Happiest beside a friend.',
    per: {
      social: 0.8,
      play: 0.3,
      lazy: 0.55,
    },
    k: {
      joy: 1.1,
    },
    pet: 1.25,
  },
};

export const personalityOf = (p) => PERSONALITIES[p.data.pn] || PERSONALITIES.gentle;
export const needDrain = (p, k) => personalityOf(p).k[k] || 1;
export const hasPersonality = (p, ...a) => a.includes(p.data.pn);

export function ensurePersonality(d) {
  if (!Object.hasOwn(PERSONALITIES, d.pn || '')) {
    const q = d.per;
    const h = hashNoise(3, (d.id || 'x').charCodeAt(0), (d.id || 'xy').charCodeAt((d.id || 'xy').length - 1));
    d.pn =
      q.bold < 0.22
        ? 'fearful'
        : q.social > 0.78
          ? h < 0.5
            ? 'loving'
            : 'chatty'
          : q.play > 0.74
            ? h < 0.5
              ? 'mischief'
              : 'playful'
            : q.lazy > 0.72
              ? 'sleepy'
              : q.social < 0.22
                ? 'proud'
                : q.bold > 0.78
                  ? 'brave'
                  : Object.keys(PERSONALITIES)[(h * 11) | 0];
  }
  if (d.pnd !== d.pn) {
    Object.assign(d.per, PERSONALITIES[d.pn].per);
    d.pnd = d.pn;
  }
  d.tru = clamp(+(d.tru ?? (d.pn === 'fearful' ? 20 : 60)) || 0, 0, 100);
  d.potty = clamp(+(d.potty ?? 85) || 0, 0, 100);
  quirks(d);
  return d;
}
/* fear lives on top of whatever they are doing: low body, tail down, ears back */

export /* fear lives on top of whatever they are doing: low body, tail down, ears back */
const baseFear = (p) => (hasPersonality(p, 'fearful') ? 0.42 * (1 - p.data.tru / 100) : 0);

export function updateMoods(dt) {
  for (const pet of pets) {
    pet.fear = Math.max(baseFear(pet), (pet.fear || 0) - dt * 0.09);
    if (!pet.root.visible || session.mode !== 'play') {
      continue;
    }
    // a soft word when their nature shows
    if (pet.petted > clock.now && !pet.script) {
      pet.pt0 = (pet.pt0 || 0) + dt;
      pet.data.tru = Math.min(100, pet.data.tru + dt * 0.5);
      if (pet.pt0 > 5.5) {
        pet.pt0 = 0;
        petTalk(pet);
      }
    } else {
      pet.pt0 = Math.max(0, (pet.pt0 || 0) - dt);
    }
  }
  // now and then, something goes bump
  if ((bumpT -= dt) < 0) {
    bumpT = randomBetween(190, 110);
    if (session.mode === 'play' && !stageNow() && !session.openGame && petsHere().length) {
      nightNoise();
    }
  }
}

export let bumpT = 80;

export function petTalk(pet) {
  const n = pet.data.name;
  if (hasPersonality(pet, 'loving')) {
    pet.delight = 1;
    emitParticles('heart', pet.headPos(), 4);
    pet.wiggleTimer = 0.3;
    say(n + ' leans all their weight into your hand.');
  } else if (hasPersonality(pet, 'chatty')) {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        if (pet.root.visible) {
          pet.open(0.3);
          sound.voice(pet);
          emitParticles('note', pet.headPos().add(vec3(0, 0.2, 0)), 1);
        }
      }, i * 520);
    }
    say(n + ' answers you. At length.');
  } else if (hasPersonality(pet, 'proud')) {
    pet.ovr = (pet.ovr || 0) + 3;
    pet.slowBlink();
    say(n + ' allows it. For now.');
  } else if (hasPersonality(pet, 'fearful')) {
    say(
      pet.data.tru > 95
        ? n + ' closes their eyes. You are safe here.'
        : 'Good, nice and slow. ' + n + ' trusts you a little more.',
    );
    pet.slowBlink();
    emitParticles('heart', pet.headPos(), 1);
    if (pet.data.tru >= 99 && !pet.data.brv) {
      pet.data.brv = 1;
      writeDiary(n + ' isn’t scared any more.');
      sound.yay();
      say(n + ' has learned to trust you completely!');
      earnCoins(REWARDS.earnedTrust.coins, 'trust');
    }
  } else if (hasPersonality(pet, 'mischief')) {
    pet.open(0.2);
    pet.wiggleTimer = 0.6;
    say(n + ' is being suspiciously good.');
  } else if (hasPersonality(pet, 'sleepy')) {
    pet.yawn();
    pet.slowBlink();
    say(n + ' is drifting off under your hand.');
  } else if (hasPersonality(pet, 'playful')) {
    pet.hop(0.12);
    say(n + ' thinks your hand is a toy.');
  } else if (hasPersonality(pet, 'foodie')) {
    pet.open(0.4);
    say(n + ' checks your hand for snacks.');
  } else if (hasPersonality(pet, 'brave')) {
    say(n + ' stands tall and lets you scratch their chest.');
  } else if (hasPersonality(pet, 'curious')) {
    pet.headTiltTimer = 1;
    pet.headTiltAngle = 0.35;
    say(n + ' sniffs every finger.');
  } else {
    pet.slowBlink();
    emitParticles('heart', pet.headPos(), 2);
    say(n + ' rests their chin on your hand.');
  }
}
/* loud or sudden things: the nervous hide, the brave go and look */

export /* loud or sudden things: the nervous hide, the brave go and look */
function startle(x, z, by) {
  for (const pet of petsHere()) {
    if (pet === by || pet.activity === 'bath' || (pet.script && pet.script.stage)) {
      continue;
    }
    if (careOf(pet.data).deaf) {
      deafCue(pet);
      continue;
    }
    if (chance(seniorAmount(pet.data) * 0.6)) {
      continue;
    } /* old ears miss things */
    const shy = (hasPersonality(pet, 'fearful') && pet.data.tru < 92) || pet.data.per.bold < 0.2;
    if (shy) {
      pet.fear = 1;
      if (!pet.free && pet.pos.y < 0.05) {
        stopPetScript(pet);
        playSolo(pet, 'hide');
      } else {
        pet.look = pet.lookAt = vec3(x, 0.4, z);
        pet.glanceTimer = 2;
      }
    } else if (hasPersonality(pet, 'brave') && isPetFree(pet)) {
      stopPetScript(pet);
      pet.gx = [x, z];
      playSolo(pet, 'guard');
    } else if (isPetFree(pet)) {
      pet.look = pet.lookAt = vec3(x, 0.4, z);
      pet.glanceTimer = 2.5;
      pet.headTiltTimer = 1;
      pet.headTiltAngle = 0.25;
    }
  }
}

export function nightNoise() {
  const b = walkableBounds();
  const x = chance(0.5) ? b.x0 : b.x1;
  const o = pick(
    session.place === 'yard'
      ? ['A branch snapped.', 'A car door shut somewhere.', 'Thunder, a long way off.']
      : ['Something rattled outside.', 'The pipes went clunk.', 'Somebody knocked next door.'],
  );
  sound.tone(110, 50, 0.35, 'triangle', 0.22);
  sound.tone(75, 40, 0.5, 'sine', 0.2, 0.12);
  say(o);
  startle(x, b.z0 + 0.3);
}
