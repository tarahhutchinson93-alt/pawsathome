/**
 * Talking without sound, or without sight
 */
import { sound } from '../../audio/sound-effects.js';
import { extensible } from '../../core/extensible.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { currentPlaceKey, petsHere } from '../../house/travel.js';
import { SOLO_HABITS, angleTo, playSolo, setStatus } from '../behavior/furniture-use.js';
import { hasGear } from './care-gear.js';
import { feelitAlone } from './feelit-alone.js';
import { mappingAlone } from './mapping-alone.js';
import { tricksFor } from './petting.js';
import { NO_SPECIAL_NEEDS, careOf } from './special-needs.js';
import { stageOf } from '../growth/life-stages.js';
import { freeSpot } from '../movement/personal-space.js';
import { angleToCamera, naturalChoices, spotInFront } from '../personality/persona-habits.js';
import { hasPersonality } from '../personality/personas.js';
import { NATURAL_SCENES, PAIR_SCENE_TEXT, pairChoices, pointBeside } from '../social/chemistry.js';
import { PAIR_SCENES, isPetFree, midpoint } from '../social/together.js';
import { holdPose, stopPetScript, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { taps } from '../../state/taps.js';
import { createElement } from '../../ui/hud.js';
import { setTool } from '../../ui/toolbar.js';

export const HAND_SIGNS = {
  come: 'You wave both hands toward you: come',
  sit: 'You sweep your palm up: sit',
  lie: 'You lower your flat hand: lie down',
  paw: 'You hold out an open hand: shake',
  beg: 'You raise two fingers: beg',
  spin: 'You draw a circle in the air: spin',
  roll: 'You roll one hand over: roll over',
  jump: 'You flick your hand up: jump',
  speak: 'You open and close your hand: speak',
  five: 'You hold up your palm: high five',
  boop: 'You point to your nose: boop',
  tall: 'You raise your hand high: stand tall',
  blink: 'You close your eyes slowly: slow blink',
  knead: 'You press two fists down, one by one: make biscuits',
  flop: 'You tip your hand sideways: flop over',
  pounce: 'You wiggle a finger on the floor: pounce',
  meow: 'You tap your lips: meow',
};

export const TOUCH_CUES = {
  sit: 'You touch their back lightly: sit',
  lie: 'You stroke down one shoulder: lie down',
  paw: 'You tap one paw: shake',
  come: 'You tap the floor twice: come',
};

export const getAttention = (p) => p.eyeT > clock.now || (p.petted > clock.now - 6 && p.petted > 0);

export function canUseCues(pet, k) {
  const c = careOf(pet.data);
  if (!c.deaf) {
    return true;
  }
  if (hasGear(pet.data, 'collar')) {
    pet.eyeT = clock.now + 25;
    return true;
  }
  if (c.blind) {
    if (getAttention(pet)) {
      pet.eyeT = clock.now + 22;
      return true;
    }
    sound.pop();
    say(pet.data.name + ' can’t see or hear you yet. Tap the floor, or stroke them first.');
    return false;
  }
  if (getAttention(pet) && !pet.isDozing) {
    pet.eyeT = clock.now + 25;
    return true;
  }
  sound.pop();
  say(
    pet.data.name +
      (pet.isDozing ? ' is fast asleep.' : ' isn’t looking your way.') +
      ' Stomp softly or wave to get their attention.',
  );
  return false;
}

export function callOut(p, k) {
  const c = careOf(p.data);
  if (c.deaf) {
    return c.blind
      ? TOUCH_CUES[k] || 'You give ' + p.data.name + ' their touch signal'
      : HAND_SIGNS[k] || 'You sign to ' + p.data.name;
  }
  if (c.blind) {
    p.hrT = clock.now + 4;
  }
  return (
    '“' +
    p.data.name +
    ', ' +
    tricksFor(p)
      .find((t) => t[0] === k)[1]
      .toLowerCase() +
    '!”'
  );
}

export const cueTray = extensible(function (p) {
  const c = p && careOf(p.data);
  const A = [];
  if (!c) {
    return A;
  }
  const B = (n, k) => {
    const b = createElement('button', n, () => giveCue(k));
    b.className = 'chal';
    A.push(b);
  };
  if (c.deaf && hasGear(p.data, 'collar')) B('Buzz the collar', 'buzz');
  if (c.deaf) {
    B(c.blind ? 'Tap the floor' : 'Stomp softly', 'stomp');
    if (!c.blind) {
      B('Wave', 'wave');
      B('Flick the lights', 'flash');
    }
  } else if (c.blind) {
    B('Say their name', 'name');
  }
  return A;
});

export function giveCue(k) {
  const pet = session.selectedPet;
  if (!pet || pet.activity === 'bath' || pet.activity === 'eat') {
    return;
  }
  const c = careOf(pet.data);
  const n = pet.data.name;
  sound.init();
  const look = (d, t) =>
    setTimeout(() => {
      if (pet !== session.selectedPet || session.mode !== 'play') {
        return;
      }
      stopPetScript(pet);
      pet.isDozing = false;
      pet.set('idle', {
        t: 7,
        pose: 'sit',
      });
      pet.eyeT = clock.now + 25;
      pet.wantYaw = angleToCamera(pet);
      pet.look = pet.lookAt = camera3d.position;
      pet.glanceTimer = 7;
      pet.hrT = clock.now + 5;
      pet.headTiltTimer = 0.8;
      pet.headTiltAngle = 0.3;
      pet.delight = 0.5;
      emitParticles('q', pet.headPos(), 1);
      say(t);
    }, d);
  if (k === 'buzz') {
    sound.tone(140, 140, 0.22, 'square', 0.03);
    pet.wiggleTimer = 0.2;
    look(300, n + ' felt the buzz. That means: look at me!');
  } else if (k === 'stomp') {
    sound.tone(70, 44, 0.16, 'sine', 0.4);
    emitParticles('star', vec3(pet.pos.x + 0.35, 0.05, pet.pos.z + 0.45), 2, {
      z: 0.08,
    });
    pet.wiggleTimer = 0.25;
    look(
      520,
      c.blind
        ? n + ' felt that. A nose comes up to find you.'
        : n + ' felt it through the floor. All eyes on you.',
    );
  } else if (k === 'flash') {
    taps.flashTimer = 0.9;
    look(700, n + ' saw the lights blink. That means: look at me!');
  } else if (k === 'wave') {
    sound.pop();
    if (pet.isDozing) {
      return say('Eyes closed, so ' + n + ' can’t see you wave. Try a soft stomp.');
    }
    const a = Math.abs(
      Math.atan2(Math.sin(angleToCamera(pet) - pet.yaw), Math.cos(angleToCamera(pet) - pet.yaw)),
    );
    if (a > 1.7 && chance(0.6)) {
      say(n + ' has their back to you. Try a soft stomp.');
    } else {
      look(350, n + ' spotted you waving. All eyes on you.');
    }
  } else {
    sound.tone(620, 760, 0.16, 'triangle', 0.16);
    look(420, n + ' knows that voice anywhere.');
  }
}

export function deafCue(pet) {
  if (!isPetFree(pet) || pet.isDozing) {
    return;
  }
  const o = petsHere().filter((other) => other !== pet && !careOf(other.data).deaf && !other.isVisitor);
  if (o.length && !careOf(pet.data).blind) {
    const other = pick(o);
    setTimeout(() => {
      if (isPetFree(pet)) {
        pet.look = pet.lookAt = other.headPos();
        pet.glanceTimer = 2.5;
        pet.headTiltTimer = 1;
        pet.headTiltAngle = 0.3;
        if (pet.loc === currentPlaceKey() && chance(0.6)) {
          say(pet.data.name + ' didn’t hear a thing, but noticed ' + other.data.name + ' jump.');
        }
      }
    }, 500);
  } else if (pet.loc === currentPlaceKey() && chance(0.5)) {
    say(pet.data.name + ' didn’t hear a thing.');
  }
}
/* being touched is a surprise if you didn't see or hear it coming */

export /* being touched is a surprise if you didn't see or hear it coming */
function touchCue(pet) {
  const c = careOf(pet.data);
  if (c === NO_SPECIAL_NEEDS) {
    return;
  }
  const fresh = !(pet.petted > clock.now);
  if (fresh && (c.deaf || c.blind) && !(pet.tchT > clock.now)) {
    if (pet.isDozing && hasGear(pet.data, 'collar')) {
      say(pet.data.name + ' felt a soft buzz first, and wakes up slowly.');
    } else if (pet.isDozing) {
      pet.fear = Math.max(pet.fear || 0, hasPersonality(pet, 'fearful') ? 0.8 : 0.35);
      pet.shake2 = 0.3;
      say(pet.data.name + ' wakes with a start, sniffs your hand, and it’s you.');
    } else if (!getAttention(pet) && chance(0.5)) {
      pet.hop(0.06);
      say(
        c.blind
          ? pet.data.name + ' sniffs your hand first. Ah. You.'
          : 'Oh! ' + pet.data.name + ' didn’t hear you coming.',
      );
    }
    pet.tchT = clock.now + 18;
  }
  pet.eyeT = clock.now + 25;
}
/* scenes of their own */

/** Runs once at start-up, in the order listed in app/features.js. */

/* scenes of their own */

/** Runs once at start-up, in the order listed in app/features.js. */
const moreSoloHabits = {
  *checkin(pet) {
    const q = spotInFront(pet);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    setStatus(pet, 'checking in with you');
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.eyeT = clock.now + 25;
    yield seconds(2.4);
    pet.headTiltTimer = 1;
    pet.headTiltAngle = 0.3;
    yield seconds(1.6);
    pet.delight = 0.6;
    if (pet === session.selectedPet && chance(0.4)) {
      say(pet.data.name + ' looks up to see what you’re saying.');
    }
    yield seconds(2.5);
    holdPose(pet, 'lie', angleToCamera(pet), camera3d.position);
    yield seconds(4);
  },
  feelit: feelitAlone,
  *loudly(pet) {
    setStatus(pet, 'has no idea how loud that was');
    holdPose(pet, 'stand', angleToCamera(pet), camera3d.position);
    for (let i = 0; i < 3; i++) {
      pet.open(0.35);
      sound.voice(pet);
      pet.hop(0.05);
      yield seconds(0.55);
    }
    pet.headTiltTimer = 1.2;
    pet.headTiltAngle = 0.35;
    if (pet === session.selectedPet) {
      say(pet.data.name + ' has no idea how loud that was.');
    }
    yield seconds(1.6);
  },
  mapping: mappingAlone,
  *sniffyou(pet) {
    const q = spotInFront(pet);
    walkTo(pet, q[0], q[1], false, 'sniff');
    yield untilStill(pet);
    setStatus(pet, 'following your scent');
    holdPose(pet, 'sniff', angleToCamera(pet));
    yield seconds(1);
    holdPose(pet, 'boop', angleToCamera(pet));
    pet.delight = 0.9;
    emitParticles('heart', pet.headPos(), 2);
    if (pet === session.selectedPet) {
      say('Found you! ' + pet.data.name + ' would know you anywhere.');
    }
    yield seconds(1.4);
    holdPose(pet, 'lie', angleToCamera(pet));
    yield seconds(4);
  },
  *oops(pet) {
    const q = freeSpot(pet, pet.pos.x + randomBetween(0.9, -0.9), pet.pos.z + randomBetween(0.6, -0.6));
    walkTo(pet, q[0], q[1], true);
    yield untilStill(pet);
    setStatus(pet, 'having a wobble');
    pet.sway = 0.2;
    holdPose(pet, 'crouch');
    yield seconds(0.35);
    holdPose(pet, 'lie');
    yield seconds(0.3);
    pet.sideRollAngle = 1.35;
    yield seconds(1.5);
    pet.sideRollAngle = 0;
    yield seconds(1);
    holdPose(pet, 'stand');
    pet.shake2 = 0.4;
    yield seconds(0.6);
    pet.delight = 0.9;
    pet.hop(0.08);
    if (pet === session.selectedPet) {
      say(pet.data.name + ' fell over, got up, and carried on. Like always.');
    }
    changeNeed(pet, 'joy', 5);
    yield seconds(0.8);
  },
  *spinw(pet) {
    const b = walkableBounds();
    setStatus(pet, 'doing laps on wheels');
    for (let i = 0; i < 4; i++) {
      const q = freeCell(i % 2 ? b.x0 + 0.6 : b.x1 - 0.6, randomBetween(b.z1, b.z0 + 0.6));
      walkTo(pet, q[0], q[1], true);
      yield untilStill(pet);
    }
    pet.spinT = 1;
    yield seconds(1.3);
    holdPose(pet, 'stand', angleToCamera(pet), camera3d.position);
    pet.delight = 1;
    pet.wiggleTimer = 0.6;
    if (pet === session.selectedPet) {
      say('Two wheels, no brakes. ' + pet.data.name + ' loved that.');
    }
    changeNeed(pet, 'joy', 10);
    changeNeed(pet, 'energy', -5);
    yield seconds(1.4);
  },
};

export function setup() {
  /* scenes of their own */
  Object.assign(SOLO_HABITS, moreSoloHabits);
  /* a friend who fills in what they miss */
  PAIR_SCENES.guide = function* (petA, petB) {
    const c = careOf(petB.data);
    const n = petB.data.name;
    walkTo(petA, petB.pos.x + (petB.pos.x > petA.pos.x ? -0.62 : 0.62), petB.pos.z + 0.1);
    yield untilStill(petA);
    holdPose(petA, 'snoop', angleTo(petA, petB.pos), petB.headPos());
    yield seconds(0.7);
    holdPose(petA, 'boop');
    petB.look = petA.headPos();
    petB.hrT = clock.now + 6;
    emitParticles('heart', midpoint(petA, petB), 1);
    holdPose(petB, 'stand');
    yield seconds(0.8);
    setStatus(petA, c.blind ? 'leading ' + n : 'fetching ' + n);
    setStatus(petB, 'following ' + petA.data.name);
    const q = freeSpot(
      petA,
      petA.pos.x > 0 ? randomBetween(-1, -2.4) : randomBetween(2.4, 1),
      randomBetween(1.4, 0.2),
    );
    walkTo(petA, q[0], q[1]);
    yield seconds(0.5);
    const s = pointBeside(
      petB,
      {
        ...petA,
        pos: vec3(q[0], 0, q[1]),
        yaw: petA.yaw,
        root: petA.root,
      },
      1,
      -0.25,
    );
    walkTo(petB, s[0], s[1]);
    yield untilStill(petA, petB);
    holdPose(petA, 'sit', angleToCamera(petA), petB.headPos());
    holdPose(petB, 'sit', angleToCamera(petB));
    petB.delight = 0.8;
    changeNeed(petB, 'joy', 9);
    changeNeed(petA, 'joy', 5);
    petA.wag = 1;
    yield seconds(2);
    return c.blind
      ? petA.data.name + ' walked ' + n + ' safely across the room, shoulder to shoulder.'
      : petA.data.name +
          ' came to tell ' +
          n +
          ' something was happening. That’s what friends’ ears are for.';
  };
  NATURAL_SCENES.add('guide');
  PAIR_SCENE_TEXT.guide = 'A_ is looking out for B_';
  {
    pairChoices.extend(
      (base) =>
        function (a, b) {
          const L = base(a, b);
          for (const [x, y] of [
            [a, b],
            [b, a],
          ]) {
            const c = careOf(y.data);
            const o = careOf(x.data);
            if ((c.deaf || c.blind) && !o.deaf && !o.blind && stageOf(x.data) > 0) {
              L.push([2.2, 'guide', x, y]);
            }
          }
          return L;
        },
    );
    naturalChoices.extend(
      (base) =>
        function (p, add) {
          base(p, add);
          const c = careOf(p.data);
          if (c === NO_SPECIAL_NEEDS || p.data.energy < 22) {
            return;
          }
          const go = (k) => () => playSolo(p, k);
          const y = session.place === 'yard';
          if (c.deaf && !c.blind) {
            add(0.85, 'checkin', go('checkin'));
            add(0.5, 'loudly', go('loudly'));
          }
          if (c.deaf && !y) {
            add(0.6, 'feelit', go('feelit'));
          }
          if (c.blind) {
            add(p.novel > clock.now ? 6 : 1.2, 'mapping', go('mapping'));
            add(1, 'sniffyou', go('sniffyou'));
          }
          if (c.wob) {
            add(0.9, 'oops', go('oops'));
          }
          if (c.wheels && p.data.energy > 45) {
            add(1 * (0.4 + p.data.per.play), 'spinw', go('spinw'));
          }
        },
    );
  }
  /* sight-only toys don't mean much to a blind pet. Say so, and what does */
  setTool.extend(
    (base) =>
      function (t) {
        base(t);
        const c = session.selectedPet && careOf(session.selectedPet.data);
        if (!c || session.menu !== 'play') {
          return;
        }
        if (c.blind && ['wand', 'bub', 'dot', 'fly', 'disc'].includes(t)) {
          say(
            session.selectedPet.data.name +
              ' can’t see that one. Try the jingle ball, the squeaky duck or the wind-up mouse.',
          );
        } else if (c.blind && ['jingle', 'duck', 'mouse'].includes(t)) {
          say(
            'Good choice. ' +
              session.selectedPet.data.name +
              (c.deaf ? ' can feel this one buzz along the floor.' : ' can hear exactly where that is.'),
          );
        }
      },
  );
}
