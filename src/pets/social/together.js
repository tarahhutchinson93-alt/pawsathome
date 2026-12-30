/**
 * Together
 */
import { activityProps } from '../../activities/home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, pets, say } from '../../game/session.js';
import { currentPlaceKey } from '../../house/travel.js';
import { dropToy } from '../behavior/furniture-use.js';
import { CALM_ACTIVITIES } from '../movement/onlookers.js';
import { chaseEachOther } from './chase-each-other.js';
import { PAIR_SCENE_TEXT, chemistry } from './chemistry.js';
import { sayHello } from './say-hello.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import {
  finishScript,
  holdPose,
  playScript,
  scripts,
  untilStill,
  walkTo,
} from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { pointer } from '../../state/pointer.js';
import { props } from '../../state/props.js';
import { session } from '../../state/session.js';
import { social } from '../../state/social.js';
import { drawTray } from '../../ui/toolbar.js';

export const friendOf = (p) => {
  const o = pets.filter((q) => q !== p && q.loc === currentPlaceKey());
  return o.length ? o[social.palIndex % o.length] : null;
};

export const bondKey = (a, b) => [a.data.id, b.data.id].sort().join('+');
export const bondLevel = (a, b) => Math.min(5, Math.floor((savedGame.bond[bondKey(a, b)] || 0) / 3));
export const isPetFree = (other) =>
  other.root.visible &&
  !other.script &&
  !['trick', 'bath', 'eat', 'walk', 'show'].includes(other.activity) &&
  !(other.petted > clock.now) &&
  !(other.busy > clock.now);
export const noseReach = (pet) => pet.model.nose.z * pet.root.scale.x;

export function* meetFaceToFace(a, b, gap) {
  const mx = clamp((a.pos.x + b.pos.x) / 2, -1, 1);
  const z = clamp((a.pos.z + b.pos.z) / 2, 0.4, 1.1);
  const s = a.pos.x <= b.pos.x ? 1 : -1;
  walkTo(a, mx - s * (noseReach(a) + gap), z, !a.model.cat);
  walkTo(b, mx + s * (noseReach(b) + gap), z, !b.model.cat);
  yield untilStill(a, b);
  for (const [p, k] of [
    [a, s],
    [b, -s],
  ]) {
    p.nudge(mx - k * (noseReach(p) + gap), z, 0.25);
    holdPose(p, 'stand', (k * Math.PI) / 2, null);
    p.wag = 0.6;
  }
  yield seconds(0.55);
  return s;
}

export const midpoint = (a, b, y = 0.75) => vec3((a.pos.x + b.pos.x) / 2, y, (a.pos.z + b.pos.z) / 2 + 0.15);

export const PAIR_SCENES = {
  hello: sayHello,
  chase: chaseEachOther,
  *groom(petA, petB) {
    yield* meetFaceToFace(petA, petB, -0.12);
    holdPose(petB, petB.model.cat ? 'loaf' : 'lie');
    yield seconds(0.5);
    holdPose(petA, 'lick');
    petB.delight = 1;
    for (let i = 0; i < 5; i++) {
      petB.delight = 1;
      emitParticles('heart', petB.headPos(), 1);
      if (petA.model.cat || petB.model.cat) {
        sound.purr();
      }
      yield seconds(0.8);
    }
    petB.headTiltTimer = 0.8;
    petB.headTiltAngle = 0.2;
    return petA.data.name + ' gave ' + petB.data.name + ' a good wash.';
  },
  *nap(a, b) {
    walkTo(a, -0.27, 0.75);
    walkTo(b, 0.27, 0.75);
    yield untilStill(a, b);
    a.pos.set(-0.26, 0, 0.75);
    b.pos.set(0.26, 0, 0.75);
    holdPose(a, 'sit', 0.16);
    holdPose(b, 'sit', -0.16);
    yield seconds(0.8);
    holdPose(a, 'sleep');
    holdPose(b, 'sleep');
    yield seconds(0.8);
    for (let i = 0; i < 7; i++) {
      emitParticles(
        'z',
        pick([a, b])
          .headPos()
          .add(vec3(0.1, 0.15, 0)),
        1,
        {
          z: 0.2,
        },
      );
      if (i % 3 === 1) {
        emitParticles('heart', midpoint(a, b, 0.6), 1);
      }
      yield seconds(1.5);
    }
    holdPose(a, 'stretch');
    yield seconds(0.5);
    holdPose(b, 'stretch');
    yield seconds(1.4);
    return 'A cosy nap, side by side.';
  },
  *tussle(a, b) {
    yield* meetFaceToFace(a, b, 0.02);
    for (let i = 0; i < 4; i++) {
      const [x, y] = i % 2 ? [b, a] : [a, b];
      if (x.model.cat) {
        holdPose(x, 'five');
        yield seconds(0.35);
        y.headTiltTimer = 0.4;
        y.headTiltAngle = 0.3;
        sound.pop();
      } else {
        holdPose(x, 'bow');
        sound.voice(x);
        yield seconds(0.4);
        x.hop(0.14);
      }
      emitParticles('star', midpoint(a, b, 0.6), 2);
      holdPose(y, 'crouch');
      y.wiggleTimer = 0.5;
      yield seconds(0.65);
    }
    holdPose(b, 'lie');
    yield seconds(0.3);
    b.sideRollAngle = b.model.cat ? 1.5 : 2.7;
    b.delight = 0.8;
    yield seconds(1.5);
    emitParticles('heart', midpoint(a, b, 0.5), 3);
    return 'All play, no claws. ' + a.data.name + ' won that round.';
  },
};

export const PAIR_MENU = [
  ['hello', 'Say hello'],
  ['chase', 'Chase'],
  ['tussle', 'Play fight'],
  ['groom', 'Groom'],
  ['nap', 'Nap together'],
];

export const endPairScene = () => {
  if (props.rope) {
    props.rope.visible = false;
  }
  activityProps.box.visible = false;
};

export function playPairScene(k, a = session.selectedPet, b, auto) {
  b = b || friendOf(a);
  if (!a || !b || a.loc !== b.loc) {
    return;
  }
  if ([a, b].some((pet) => pet.activity === 'bath' || pet.activity === 'eat')) {
    return say('One of them is busy. Try again in a moment.');
  }
  let msg = '';
  if (!auto) {
    sound.pop();
    for (const s of [...scripts]) {
      if (!CALM_ACTIVITIES.includes(s.key)) {
        finishScript(s);
      }
    }
  }
  const sc = playScript(
    [a, b],
    (function* () {
      msg = yield* PAIR_SCENES[k](a, b);
      const key = bondKey(a, b);
      const l = bondLevel(a, b);
      savedGame.bond[key] = (savedGame.bond[key] || 0) + (auto ? 0.35 : 1) * (0.75 + 0.35 * chemistry(a, b));
      for (const p of [a, b]) {
        changeNeed(p, 'joy', auto ? 3 : 7);
      }
      if (!auto) {
        earnCoins(REWARDS.playTogether.coins, 'pal', REWARDS.playTogether.cooldownSeconds);
        say(bondLevel(a, b) > l ? 'They’re closer friends now! ' + msg : msg);
      }
      saveGame();
      if (session.menu === 'pals') {
        drawTray();
      }
    })(),
    () => {
      endPairScene();
      dropToy(a);
      dropToy(b);
      a.nn = 0;
    },
  );
  sc.stage = !auto || ['chase', 'tug', 'follow'].includes(k);
  sc.key = 'pal';
  if (!auto) {
    say(
      PAIR_SCENE_TEXT[k]
        ? PAIR_SCENE_TEXT[k].replace('A_', a.data.name).replace('B_', b.data.name)
        : a.data.name +
            ' and ' +
            b.data.name +
            ': ' +
            (PAIR_MENU.find((x) => x[0] === k) || [0, 'spending time together'])[1].toLowerCase(),
    );
  }
}
/* what is everyone else up to? */

export /* what is everyone else up to? */
function watchOthers(p) {
  const h = pets.find(
    (other) =>
      other !== p &&
      other.root.visible &&
      ((other.petted > clock.now && pointer.isDown) ||
        other.activity === 'trick' ||
        other.activity === 'bath' ||
        other.activity === 'eat' ||
        (other.script && !scripts.some((s) => s.ps.includes(p)))),
  );
  p.hot = h || null;
  return h;
}
