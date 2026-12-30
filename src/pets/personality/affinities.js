/**
 * Natures, in depth aff: what draws or bores them. pref: what they choose to do with things. say: what they make of it
 */
import { sound } from '../../audio/sound-effects.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { say } from '../../game/session.js';
import { bowlPosition } from '../../house/bowls.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo } from '../behavior/furniture-use.js';
import { seniorAmount } from '../growth/life-stages.js';
import { angleToCamera } from './persona-habits.js';
import { hasPersonality } from './personas.js';
import { quirk } from './quirks.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export const PERSONALITY_DEPTH = {
  loving: {
    aff: {
      sofa: 2.2,
      bigbed: 2,
      cushion: 1.5,
      tower: 0.6,
      wheel: 0.6,
    },
    pref: ['nest', 'peek', 'back'],
    say: [
      '{n} kept looking back to check you were watching.',
      '{n} would rather share the {t} with you.',
      'Nice {t}. Nicer with you on it, says {n}.',
    ],
  },
  brave: {
    aff: {
      tower: 2.4,
      slide: 2,
      tunnel2: 1.8,
      perch: 1.5,
      box: 0.7,
      bed: 0.7,
    },
    pref: ['dive', 'race', 'woof', 'claws'],
    say: [
      '{n} was not scared of the {t}. Not even slightly.',
      'The {t} has been checked. It is safe now.',
      '{n} would do that again, but higher.',
    ],
  },
  fearful: {
    aff: {
      tent: 3,
      box: 2.6,
      bed: 1.8,
      tower: 0.4,
      slide: 0.15,
      wheel: 0.2,
      player: 0.3,
      clock: 0.5,
    },
    pref: ['nap', 'nest', 'peek', 'under'],
    say: [
      'It took {n} a minute, but the {t} turned out all right.',
      '{n} checked behind the {t} twice first.',
      '{n} was very brave about the {t} today.',
    ],
  },
  mischief: {
    aff: {
      shelf: 3,
      table: 2.8,
      plant: 2.6,
      box: 1.9,
      basket: 1.7,
      bed: 0.6,
      clock: 1.6,
    },
    pref: ['knock', 'pot', 'shred', 'claws', 'popout', 'bat'],
    say: [
      'The {t} was like that already, says {n}.',
      '{n} is looking at the {t} in a way you don’t like.',
      'No comment from {n} about the {t}.',
    ],
  },
  playful: {
    aff: {
      pit: 2.6,
      wheel: 2.4,
      slide: 2.6,
      tunnel2: 2.2,
      box: 1.8,
      player: 1.7,
      bed: 0.5,
    },
    pref: ['bounce', 'bat', 'race', 'popout', 'shred'],
    say: [
      'Again! Again! {n} loves the {t}.',
      '{n} has invented three new games with the {t}.',
      'Everything is a toy. The {t} is just a big one.',
    ],
  },
  sleepy: {
    aff: {
      bed: 2.4,
      sofa: 2.2,
      bigbed: 2.6,
      cushion: 2.2,
      fire: 2.2,
      chair: 1.9,
      wheel: 0.1,
      slide: 0.2,
      tower: 0.5,
    },
    pref: ['nap', 'nest', 'toast', 'back'],
    say: [
      '{n} gives the {t} five stars. Very sleepable.',
      'That was a lot of activity. {n} needs to lie down.',
      '{n} considered the {t}, then considered a nap.',
    ],
  },
  curious: {
    aff: {
      clock: 2.6,
      tank: 2.4,
      box: 2,
      basket: 2,
      player: 1.9,
      shelf: 1.7,
      lamp: 2,
      fountain: 1.8,
      tunnel2: 1.6,
      bed: 0.6,
    },
    pref: ['sniffit', 'fish', 'tick', 'glow', 'birds', 'under'],
    say: [
      '{n} has learned four new things about the {t}.',
      'What’s behind it? What’s under it? {n} had to know.',
      '{n} sniffed the {t} all over and made notes.',
    ],
  },
  proud: {
    aff: {
      tower: 2.8,
      perch: 2.8,
      shelf: 2.2,
      chair: 1.9,
      pit: 0.2,
      slide: 0.3,
      tent: 0.6,
    },
    pref: ['birds', 'nap', 'claws'],
    say: [
      '{n} will allow the {t} to stay.',
      'That was {n}’s idea, not yours.',
      'The {t} belongs to {n} now. It always did.',
    ],
  },
  foodie: {
    aff: {
      table: 2.6,
      fountain: 1.7,
      fire: 1.4,
      sofa: 1.3,
      wheel: 0.4,
      tower: 0.6,
    },
    pref: ['sniffit', 'nap', 'pot'],
    say: [
      '{n} checked the {t} for crumbs. None. Suspicious.',
      'Good {t}. Would be better with biscuits.',
      '{n} did that for a snack. Where is the snack?',
    ],
  },
  chatty: {
    aff: {
      perch: 2.6,
      tank: 2,
      player: 2.2,
      clock: 1.4,
      tent: 0.6,
    },
    pref: ['birds', 'woof', 'fish', 'peek'],
    say: [
      '{n} told the {t} a long story.',
      '{n} has several opinions about the {t}. Here they come.',
      '{n} narrated the whole thing.',
    ],
  },
  gentle: {
    aff: {
      plant: 1.6,
      cushion: 1.8,
      sofa: 1.5,
      perch: 1.5,
      fire: 1.6,
      wheel: 0.5,
      slide: 0.5,
      table: 0.2,
    },
    pref: ['nest', 'nap', 'toast', 'sniffit', 'birds'],
    say: [
      '{n} was very careful with the {t}.',
      '{n} left the {t} exactly as it was.',
      'Slowly, softly. That’s how {n} does the {t}.',
    ],
  },
};

export const HIGH_SPOTS = ['tower', 'perch', 'shelf', 'slide', 'wheel'];

export const affinityFor = (p, k) => {
  const o = seniorAmount(p.data);
  const h = HIGH_SPOTS.includes(k)
    ? 1 - 0.88 * o
    : ['bed', 'fire', 'cushion', 'bigbed'].includes(k)
      ? 1 + 1.4 * o
      : 1;
  return (
    ((PERSONALITY_DEPTH[p.data.pn] || PERSONALITY_DEPTH.gentle).aff[k] ?? 1) *
    h *
    (quirk(p, 'sun') && k === 'perch' ? 1.8 : 1) *
    (quirk(p, 'water') && k === 'fountain' ? 3 : 1) *
    (quirk(p, 'burrow') && ['bed', 'tent', 'box', 'bigbed'].includes(k) ? 1.9 : 1)
  );
};

export const favoriteActionFor = (p, L) => {
  const f = PERSONALITY_DEPTH[p.data.pn].pref;
  const G = L.filter(
    (a) => f.includes(a.f) && !(seniorAmount(p.data) > 0.4 && ['race', 'dive', 'bounce'].includes(a.f)),
  );
  return G.length && chance(0.72) ? pick(G) : pick(L);
};

export const comment = (p, t) => {
  if (p === session.selectedPet && chance(0.55)) {
    say(
      pick(PERSONALITY_DEPTH[p.data.pn].say)
        .replace(/\{n\}/g, p.data.name)
        .replace(/\{t\}/g, t.toLowerCase()),
    );
  }
};

export /* asked to do something, each nature answers in its own way before getting on with it */
function* prelude(pet, at) {
  const n = pet.data.name;
  const ok = seniorAmount(pet.data);
  const yw = at ? angleTo(pet, at) : angleToCamera(pet);
  const r = Math.random();
  if (ok > 0.2 && r < 0.5 && pet.data.energy < 90) {
    holdPose(pet, 'stretch');
    say(n + ' eases those old bones into it.');
    yield 1.3 + ok;
    return;
  }
  if (r > 0.62) {
    return;
  }
  if (hasPersonality(pet, 'fearful') && pet.data.tru < 92) {
    holdPose(pet, 'crouch', yw, at ? vec3(at.x, 0.5, at.z) : null);
    pet.fear = Math.max(pet.fear, 0.55);
    say(n + ' isn’t sure about this…');
    yield seconds(1.4);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    yield seconds(1.2);
    say('…but you asked, so ' + n + ' is trying.');
    pet.data.tru = Math.min(100, pet.data.tru + 1.2);
    yield seconds(0.4);
  } else if (hasPersonality(pet, 'proud')) {
    holdPose(pet, 'sit', yw + 2.4, null);
    pet.slowBlink();
    say(n + ' heard you. ' + n + ' is deciding.');
    yield seconds(2);
    pet.wantYaw = yw;
    yield seconds(0.5);
  } else if (hasPersonality(pet, 'mischief')) {
    const q = freeCell(pet.pos.x + randomBetween(1.2, -1.2), pet.pos.z + randomBetween(0.6, -0.6));
    holdPose(pet, 'bow', angleToCamera(pet), camera3d.position);
    pet.wiggleTimer = 0.7;
    yield seconds(0.7);
    walkTo(pet, q[0], q[1], true);
    yield untilStill(pet);
    say(n + ' did something else first. Obviously.');
    yield seconds(0.3);
  } else if (hasPersonality(pet, 'sleepy')) {
    pet.yawn();
    holdPose(pet, 'stretch');
    say('Now? Oh, all right.');
    yield seconds(1.7);
  } else if (hasPersonality(pet, 'playful')) {
    holdPose(pet, 'bow', angleToCamera(pet), camera3d.position);
    pet.wiggleTimer = 0.8;
    pet.hop(0.15);
    yield seconds(0.8);
    pet.hop(0.3);
    yield seconds(0.4);
  } else if (hasPersonality(pet, 'brave')) {
    holdPose(pet, 'stand', yw);
    pet.open(0.25);
    sound.voice(pet);
    pet.hop(0.08);
    yield seconds(0.5);
  } else if (hasPersonality(pet, 'curious')) {
    holdPose(pet, 'snoop', yw, at ? vec3(at.x, 0.4, at.z) : null);
    pet.headTiltTimer = 1.1;
    pet.headTiltAngle = 0.38;
    yield seconds(1.1);
  } else if (hasPersonality(pet, 'chatty')) {
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    for (let i = 0; i < 2; i++) {
      pet.open(0.3);
      sound.voice(pet);
      emitParticles('note', pet.headPos().add(vec3(0, 0.2, 0)), 1);
      yield seconds(0.5);
    }
  } else if (hasPersonality(pet, 'foodie')) {
    holdPose(pet, 'sit', angleTo(pet, bowlPosition('food')), bowlPosition('food'));
    yield seconds(1);
    pet.wantYaw = angleToCamera(pet);
    pet.look = camera3d.position;
    pet.headTiltTimer = 0.7;
    pet.headTiltAngle = 0.3;
    say(n + ' wants to know if there’s a snack in it.');
    yield seconds(1);
  } else if (hasPersonality(pet, 'loving')) {
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.delight = 0.8;
    emitParticles('heart', pet.headPos(), 2);
    yield seconds(0.9);
  } else {
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.slowBlink();
    yield seconds(1);
  }
}

export function* favoredItem(p, g, at, name) {
  yield* prelude(p, at);
  yield* g;
  if (name) {
    comment(p, name);
  }
}
