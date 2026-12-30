/**
 * More to do with every object each entry: label, who (0 dogs, 1 cats, 2 both), script
 */
import { sound } from '../audio/sound-effects.js';
import { REWARDS } from '../config/rewards.js';
import { pick, randomBetween, vec3 } from '../core/helpers.js';
import { PI, seconds } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d, scene } from '../engine/renderer.js';
import { roundedBox } from '../engine/shapes.js';
import { earnCoins } from '../game/coins.js';
import { changeNeed, say } from '../game/session.js';
import { freeCell } from './pathfinding.js';
import {
  angleTo,
  approach,
  chatter,
  checkFavoriteSpot,
  climbOff,
  climbOn,
  mouthAt,
  setStatus,
  slumber,
  toyMesh,
  useItem,
} from '../pets/behavior/furniture-use.js';
import { scoopLitter } from '../pets/care/potty.js';
import { freeSpot } from '../pets/movement/personal-space.js';
import { angleToCamera } from '../pets/personality/persona-habits.js';
import { hasPersonality, startle } from '../pets/personality/personas.js';
import { noseReach } from '../pets/social/together.js';
import { savedGame } from '../save/game-save.js';
import { holdPose, localPoint, untilStill, walkTo } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { session } from '../state/session.js';
import { taps } from '../state/taps.js';
import { openCloset } from '../ui/closet.js';
import { createElement } from '../ui/hud.js';
import { drawTray } from '../ui/toolbar.js';

export let RESTING_ACTIONS;
export let ACTIONS_BY_ITEM;

export const standBeside = function* (pet, it, side, fast) {
  const q = approach(it, side);
  walkTo(pet, q[0], q[1], fast);
  yield untilStill(pet);
  pet.wantYaw = angleTo(pet, it.o.position);
};

export const mainSeat = (it) => (it.F.sp ? it.F.sp[0] : [0, 0]);

export const napOn = function* (p, it) {
  yield* climbOn(p, it, ...mainSeat(it), it.F.h);
  checkFavoriteSpot(p, it.k);
  p.nest = it.k === 'bed';
  yield* slumber(p, randomBetween(26, 16), it.o.rotation.y);
  p.nest = false;
  yield* climbOff(p);
};

export const ITEM_ACTIONS = {
  bounce: function* (pet, it) {
    yield* climbOn(pet, it, ...mainSeat(it), it.F.h);
    setStatus(pet, 'bouncing');
    for (let i = 0; i < 7; i++) {
      pet.pose = i % 3 === 2 ? 'bow' : 'stand';
      pet.hop(0.24);
      pet.delight = 0.7;
      pet.wantYaw = it.o.rotation.y + randomBetween(0.8, -0.8);
      sound.tone(200 + i * 18, 120, 0.12, 'sine', 0.12);
      if (!pet.model.cat && i % 3 === 0) {
        sound.voice(pet);
      }
      yield seconds(0.56);
    }
    changeNeed(pet, 'joy', 9);
    if (pet === session.selectedPet) {
      say('Boing! Don’t tell the sofa makers.'.replace('sofa', it.F.n.toLowerCase()));
    }
    yield* climbOff(pet);
  },
  nest: function* (pet, it) {
    yield* climbOn(pet, it, ...mainSeat(it), it.F.h);
    setStatus(pet, 'making a nest');
    for (let r = 0; r < 2; r++) {
      pet.spinT = 1;
      holdPose(pet, 'stand');
      yield seconds(1.2);
      holdPose(pet, pet.model.cat ? 'knead' : 'dig');
      for (let i = 0; i < 4; i++) {
        sound.tone(randomBetween(260, 200), 140, 0.05, 'triangle', 0.05);
        yield seconds(0.28);
      }
    }
    pet.nest = it.k === 'bed';
    holdPose(pet, 'curl', it.o.rotation.y);
    pet.slowBlink();
    changeNeed(pet, 'energy', 10);
    changeNeed(pet, 'joy', 5);
    yield seconds(5);
    pet.nest = false;
    yield* climbOff(pet);
  },
  back: function* (pet, it) {
    yield* climbOn(pet, it, ...mainSeat(it), it.F.h);
    setStatus(pet, 'belly up');
    holdPose(pet, 'lie', it.o.rotation.y + 0.3);
    yield seconds(0.7);
    pet.sideRollAngle = pet.model.cat ? 1.7 : 2.8;
    for (let i = 0; i < 5; i++) {
      pet.wiggleTimer = 0.3;
      pet.delight = 0.6;
      yield seconds(0.9);
    }
    pet.sideRollAngle = 0;
    changeNeed(pet, 'joy', 8);
    yield seconds(1);
    yield* climbOff(pet);
  },
  peek: function* (pet, it) {
    yield* standBeside(pet, it, [-it.F.w / 2 - 0.42, -0.05], false);
    setStatus(pet, 'hiding, badly');
    holdPose(pet, 'crouch', it.o.rotation.y + 0.4, camera3d.position);
    yield seconds(1.6);
    pet.look = null;
    holdPose(pet, 'lie');
    yield seconds(1.4);
    holdPose(pet, 'crouch', null, camera3d.position);
    pet.wiggleTimer = 0.8;
    yield seconds(0.9);
    const q = freeCell(pet.pos.x + 0.4, pet.pos.z + 1.2);
    pet.hop(0.34);
    walkTo(pet, q[0], q[1], true);
    yield untilStill(pet);
    pet.open(0.5);
    sound.voice(pet);
    holdPose(pet, pet.model.cat ? 'sit' : 'bow', angleToCamera(pet), camera3d.position);
    emitParticles('star', pet.headPos(), 5);
    changeNeed(pet, 'joy', 9);
    if (pet === session.selectedPet) {
      say('Boo! ' + pet.data.name + ' was there the whole time.');
    }
    yield seconds(1.8);
  },
  claws: function* (pet, it) {
    yield* standBeside(pet, it, [0, it.F.d / 2 + 0.4]);
    holdPose(pet, 'stretch');
    yield seconds(0.9);
    holdPose(pet, 'claw', null, vec3(it.o.position.x, 1, it.o.position.z));
    setStatus(pet, 'sharpening claws');
    for (let i = 0; i < 11; i++) {
      sound.tone(randomBetween(420, 300), 160, 0.07, 'sawtooth', 0.03, 0, [1800, 1400, 900]);
      yield seconds(0.23);
    }
    changeNeed(pet, 'joy', 5);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.slowBlink();
    if (pet === session.selectedPet && it.k !== 'tower') {
      say(pet.data.name + '! That’s not a scratching post.');
    }
    yield seconds(1.4);
  },
  nap: napOn,
  sniffit: function* (pet, it) {
    for (const s of [
      [-it.F.w / 2 - 0.42, 0],
      [0, it.F.d / 2 + 0.42],
      [it.F.w / 2 + 0.42, 0],
    ]) {
      yield* standBeside(pet, it, s);
      holdPose(pet, 'sniff');
      yield seconds(0.9);
    }
    pet.headTiltTimer = 1.2;
    pet.headTiltAngle = 0.35;
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    changeNeed(pet, 'joy', 4);
    if (hasPersonality(pet, 'curious')) {
      changeNeed(pet, 'joy', 5);
    }
    yield seconds(1.6);
  },
  /* cat tower */
  bat: function* (pet, it) {
    const [x, z] = localPoint(it.o, 0.1, 0.86);
    walkTo(pet, x, z);
    yield untilStill(pet);
    const y = it.o.rotation.y + Math.PI;
    const b = it.o.children[8];
    const s = it.o.children[7];
    const bx = 0.1;
    const bz = 0.24;
    setStatus(pet, 'batting the pompom');
    holdPose(pet, 'sit', y, vec3(it.o.position.x, 1, it.o.position.z));
    yield seconds(0.7);
    let v = 0;
    let a = 0;
    for (let i = 0; i < 8; i++) {
      holdPose(pet, i % 4 === 3 ? 'beg' : 'five', y);
      v += i % 2 ? 3.4 : -3.4;
      sound.pop();
      for (let t = 0; t < 0.62; t += clock.frameSeconds) {
        v += (-a * 46 - v * 1.6) * clock.frameSeconds;
        a += v * clock.frameSeconds;
        b.position.x = bx + Math.sin(a) * 0.4;
        b.position.z = bz + Math.abs(Math.sin(a)) * 0.1;
        s.rotation.z = a * 0.9;
        pet.look = b.getWorldPosition(vec3(0, 0, 0));
        yield seconds(0);
      }
    }
    for (let t = 0; t < 1; t += clock.frameSeconds) {
      a *= 0.9 ** (clock.frameSeconds * 30);
      b.position.x = bx + Math.sin(a) * 0.4;
      s.rotation.z = a * 0.9;
      yield seconds(0);
    }
    b.position.set(bx, 1.03, bz);
    s.rotation.z = 0;
    changeNeed(pet, 'joy', 10);
    pet.delight = 0.8;
    holdPose(pet, 'groom');
    yield seconds(2);
  },
  race: function* (pet, it) {
    const q = approach(it, [-0.42, it.F.d / 2 + 0.42]);
    walkTo(pet, q[0], q[1], true);
    yield untilStill(pet);
    pet.off0 = q;
    const [a, b] = localPoint(it.o, -0.42, 0.12);
    const [c, d] = localPoint(it.o, 0.45, -0.12);
    pet.free = true;
    setStatus(pet, 'racing up the tower');
    for (let r = 0; r < 2; r++) {
      pet.leap(a, 0.84, b);
      yield () => !pet.leapArc;
      pet.leap(c, 1.56, d);
      yield () => !pet.leapArc;
      holdPose(pet, 'stand', angleToCamera(pet), camera3d.position);
      pet.wiggleTimer = 0.4;
      pet.open(0.2);
      yield seconds(0.5);
      pet.leap(a, 0.84, b);
      yield () => !pet.leapArc;
      if (r < 1) {
        pet.leap(q[0], 0, q[1]);
        yield () => !pet.leapArc;
        yield seconds(0.15);
      }
    }
    yield* climbOff(pet);
    changeNeed(pet, 'joy', 11);
    changeNeed(pet, 'energy', -5);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    if (pet === session.selectedPet) {
      say('Two laps of the tower! ' + pet.data.name + ' is very pleased.');
    }
    yield seconds(1.6);
  },
  dive: function* (pet, it) {
    const q = approach(it, [-0.42, it.F.d / 2 + 0.42]);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    pet.off0 = q;
    const [a, b] = localPoint(it.o, -0.42, 0.12);
    const [c, d] = localPoint(it.o, 0.45, -0.12);
    pet.free = true;
    pet.leap(a, 0.84, b);
    yield () => !pet.leapArc;
    yield seconds(0.3);
    pet.leap(c, 1.56, d);
    yield () => !pet.leapArc;
    holdPose(pet, 'crouch', it.o.rotation.y, vec3(c, 0, d + 2));
    setStatus(pet, 'getting ready');
    pet.wiggleTimer = 1.4;
    yield seconds(1.5);
    const e = freeCell(c, d + 1.7);
    pet.leap(e[0], 0, e[1]);
    pet.open(0.5);
    yield () => !pet.leapArc;
    pet.free = false;
    pet.off0 = null;
    emitParticles('star', vec3(e[0], 0.2, e[1]), 8, {
      sp: 3,
    });
    sound.tone(140, 70, 0.15, 'triangle', 0.2);
    pet.delight = 0.9;
    changeNeed(pet, 'joy', 11);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    if (pet === session.selectedPet) {
      say('Superhero landing!');
    }
    yield seconds(1.8);
  },
  under: function* (pet, it) {
    const q = approach(it, [0, it.F.d / 2 + 0.42]);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    pet.off0 = q;
    pet.free = true;
    holdPose(pet, 'crouch', angleTo(pet, it.o.position));
    yield seconds(0.5);
    const [a, b] = localPoint(it.o, 0.02, 0.2);
    pet.leap(a, 0.1, b);
    yield () => !pet.leapArc;
    setStatus(pet, 'in the secret den');
    holdPose(pet, 'loaf', it.o.rotation.y);
    yield seconds(3);
    for (let i = 0; i < 3; i++) {
      holdPose(pet, 'five', it.o.rotation.y, camera3d.position);
      yield seconds(0.5);
      holdPose(pet, 'loaf');
      yield seconds(1.3);
    }
    changeNeed(pet, 'joy', 7);
    if (pet === session.selectedPet) {
      say('Nobody can see ' + pet.data.name + ' in there. Officially.');
    }
    yield* climbOff(pet);
  },
  woof: function* (pet, it) {
    yield* standBeside(pet, it, [0, it.F.d / 2 + 0.42], true);
    for (let i = 0; i < 3; i++) {
      holdPose(pet, 'reach', null, vec3(it.o.position.x, 1.6, it.o.position.z));
      pet.open(0.3);
      sound.voice(pet);
      pet.hop(0.14);
      yield seconds(0.8);
    }
    holdPose(pet, 'sit');
    pet.headTiltTimer = 1.6;
    pet.headTiltAngle = 0.35;
    changeNeed(pet, 'joy', 5);
    if (pet === session.selectedPet) {
      say(pet.data.name + ' would like to know how cats do that.');
    }
    yield seconds(1.8);
  },
  /* the rest */
  knock: function* (pet, it) {
    if (!pet.model.cat) {
      yield* ITEM_ACTIONS.sniffit(pet, it);
      return;
    }
    yield* climbOn(pet, it, 0, 0.02, it.F.h);
    setStatus(pet, 'eyeing a book');
    const k = roundedBox(0.16, 0.05, 0.22, 0.012, matte(pick(['#d9534f', '#4a9fb8', '#f2b134'])), 0, 0, 0);
    const [x, z] = localPoint(it.o, 0.45, 0.06);
    k.position.set(x, it.F.h + 0.03, z);
    k.castShadow = true;
    scene.add(k);
    pet.prop = k;
    yield seconds(1);
    for (let i = 0; i < 3; i++) {
      holdPose(pet, 'five', angleTo(pet, k.position), k.position);
      yield seconds(0.4);
      k.position.z += 0.05;
      holdPose(pet, 'sit', null, camera3d.position);
      yield seconds(0.8);
    }
    let vy = 0;
    while (k.position.y > 0.03) {
      vy += 9 * clock.frameSeconds;
      k.position.y = Math.max(0.03, k.position.y - vy * clock.frameSeconds);
      k.position.z += 0.5 * clock.frameSeconds;
      k.rotation.x += 5 * clock.frameSeconds;
      yield seconds(0);
    }
    k.rotation.x = 0;
    sound.tone(160, 80, 0.12, 'triangle', 0.25);
    startle(k.position.x, k.position.z, pet);
    pet.slowBlink();
    if (pet === session.selectedPet) {
      say('Thud. ' + pet.data.name + ' has reviewed that book.');
    }
    changeNeed(pet, 'joy', 9);
    yield seconds(2.5);
    yield* climbOff(pet);
    scene.remove(k);
    pet.prop = null;
  },
  pot: function* (pet, it) {
    yield* standBeside(pet, it);
    setStatus(pet, 'digging in the plant pot');
    holdPose(pet, 'dig');
    for (let i = 0; i < 10; i++) {
      emitParticles(
        'dirt',
        vec3(
          it.o.position.x + (pet.pos.x - it.o.position.x) * 0.4,
          0.42,
          it.o.position.z + (pet.pos.z - it.o.position.z) * 0.4,
        ),
        2,
        {
          z: 0.07,
          g: 4,
          vy: 1.1,
        },
      );
      it.o.userData.nib = clock.now + 0.3;
      sound.tone(randomBetween(160, 120), 80, 0.05, 'square', 0.04);
      yield seconds(0.25);
    }
    changeNeed(pet, 'joy', 10);
    changeNeed(pet, 'clean', -8);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.headTiltTimer = 1.4;
    pet.headTiltAngle = 0.3;
    if (pet === session.selectedPet) {
      say('There is soil everywhere. ' + pet.data.name + ' has no idea how that happened.');
    }
    yield seconds(2);
  },
  toast: function* (pet, it) {
    const [x, z] = localPoint(it.o, 0, 1.2);
    walkTo(pet, x, z);
    yield untilStill(pet);
    setStatus(pet, 'toasting their belly');
    holdPose(pet, 'lie', it.o.rotation.y + 1.4);
    yield seconds(0.7);
    pet.sideRollAngle = pet.model.cat ? 1.7 : 2.7;
    for (let i = 0; i < 5; i++) {
      pet.slowBlink();
      yield seconds(1.3);
    }
    pet.sideRollAngle = 0;
    changeNeed(pet, 'joy', 7);
    changeNeed(pet, 'energy', 12);
    yield seconds(1);
  },
  fish: function* (p, it) {
    const [x, z] = localPoint(it.o, 0, 0.85);
    const f = it.o.userData.fish;
    const yw = it.o.rotation.y + Math.PI;
    walkTo(p, x, z);
    yield untilStill(p);
    setStatus(p, 'fishing');
    for (let i = 0; i < 5; i++) {
      const q = pick(f);
      holdPose(p, i % 2 ? 'beg' : 'five', yw);
      sound.tone(900, 700, 0.05, 'sine', 0.08);
      emitParticles('drop', vec3(it.o.position.x + randomBetween(0.4, -0.4), 1.1, it.o.position.z + 0.3), 1, {
        z: 0.05,
        g: 3,
      });
      for (let t = 0; t < 0.9; t += clock.frameSeconds) {
        p.look = q.getWorldPosition(vec3(0, 0, 0));
        yield seconds(0);
      }
    }
    holdPose(p, 'sit', angleToCamera(p), camera3d.position);
    changeNeed(p, 'joy', 8);
    if (p === session.selectedPet) {
      say('The glass wins again.');
    }
    yield seconds(1.6);
  },
  popout: function* (pet, it) {
    yield* climbOn(pet, it, ...mainSeat(it), it.F.h);
    pet.hidd = 1;
    holdPose(pet, 'sleep', it.o.rotation.y, null);
    setStatus(pet, 'definitely not in there');
    yield seconds(2.6);
    for (let i = 0; i < 2; i++) {
      it.o.rotation.z = 0.03;
      yield seconds(0.12);
      it.o.rotation.z = -0.03;
      yield seconds(0.12);
    }
    it.o.rotation.z = 0;
    holdPose(pet, 'stand', null, camera3d.position);
    pet.hop(0.42);
    pet.open(0.5);
    sound.voice(pet);
    emitParticles('star', pet.headPos(), 8);
    pet.delight = 1;
    changeNeed(pet, 'joy', 10);
    if (pet === session.selectedPet) {
      say('Surprise!');
    }
    yield seconds(1.8);
    yield* climbOff(pet);
  },
  shred: function* (p, it) {
    yield* standBeside(p, it, [0, it.F.d / 2 + 0.42], true);
    setStatus(p, 'redecorating the box');
    holdPose(p, p.model.cat ? 'claw' : 'gnaw');
    for (let i = 0; i < 10; i++) {
      emitParticles(
        'conf1',
        vec3(it.o.position.x + randomBetween(0.4, -0.4), 0.4, it.o.position.z + 0.4),
        1,
        {
          z: 0.05,
          g: 2.5,
          vy: 1,
        },
      );
      sound.tone(randomBetween(700, 400), 200, 0.05, 'sawtooth', 0.025);
      if (!p.model.cat) {
        p.headShake = (i % 2 ? 1 : -1) * 0.25;
      }
      yield seconds(0.3);
    }
    p.headShake = 0;
    changeNeed(p, 'joy', 10);
    holdPose(p, 'sit', angleToCamera(p), camera3d.position);
    yield seconds(1.4);
  },
  birds: function* (p, it) {
    yield* climbOn(p, it, ...mainSeat(it), it.F.h);
    setStatus(p, 'talking to the birds');
    const yw = it.o.rotation.y + Math.PI;
    for (let i = 0; i < 4; i++) {
      holdPose(
        p,
        i % 2 ? 'stand' : 'sit',
        yw,
        vec3(it.o.position.x + randomBetween(1, -1), 2.3, it.o.position.z - 3),
      );
      if (p.model.cat) {
        chatter(p);
      } else {
        p.open(0.3);
        sound.voice(p);
      }
      yield seconds(1.5);
    }
    changeNeed(p, 'joy', 8);
    yield* climbOff(p);
  },
  tidy: function* (pet, it) {
    const n = 2;
    setStatus(pet, 'tidying up');
    for (let i = 0; i < n; i++) {
      const o = (pet.toy = toyMesh(pick(['ball', 'plush'])));
      const q = freeSpot(pet, randomBetween(2.4, -2.4), randomBetween(1.6, 0.2));
      o.position.set(q[0], 0.08, q[1]);
      walkTo(pet, q[0], q[1], !pet.model.cat);
      yield untilStill(pet);
      holdPose(pet, 'sniff');
      yield seconds(0.35);
      const a = approach(it);
      walkTo(pet, a[0], a[1], !pet.model.cat);
      while (pet.activity === 'walk') {
        o.position.copy(mouthAt(pet));
        yield seconds(0);
      }
      holdPose(pet, 'snoop', angleTo(pet, it.o.position));
      const s = o.position.clone();
      for (let t = 0; t < 1; t += clock.frameSeconds * 2.4) {
        o.position.lerpVectors(s, vec3(it.o.position.x, 0.4, it.o.position.z), t);
        o.position.y += Math.sin(t * PI) * 0.25;
        yield seconds(0);
      }
      sound.pop();
      o.userData.bye = 1;
      o.userData.drop = 0;
      o.userData.lie = 0;
      pet.toy = null;
    }
    pet.delight = 1;
    changeNeed(pet, 'joy', 9);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    emitParticles('star', pet.headPos(), 6);
    earnCoins(REWARDS.tidyUp.coins, 'tidy', REWARDS.tidyUp.cooldownSeconds);
    if (pet === session.selectedPet) {
      say('All the toys are back in the basket. Clever ' + pet.data.name + '!');
    }
    yield seconds(1.8);
  },
  tick: function* (pet, it) {
    yield* standBeside(pet, it, [0, it.F.d / 2 + 0.6]);
    setStatus(pet, 'watching the clock');
    holdPose(pet, 'sit');
    for (let t = 0; t < 7; t += clock.frameSeconds) {
      pet.look = vec3(it.o.position.x + Math.sin(clock.now * 2.6) * 0.5, 0.9, it.o.position.z);
      yield seconds(0);
    }
    pet.headTiltTimer = 1.4;
    pet.headTiltAngle = 0.35;
    changeNeed(pet, 'joy', 4);
    yield seconds(1.4);
  },
  glow: function* (pet, it) {
    yield* standBeside(pet, it);
    setStatus(pet, 'chasing the shadow');
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7;
      const q = freeCell(
        it.o.position.x + Math.cos(a) * 1,
        it.o.position.z + Math.abs(Math.sin(a)) * 0.9 + 0.5,
      );
      walkTo(pet, q[0], q[1], true);
      yield untilStill(pet);
      pet.hop(0.2);
      holdPose(pet, pet.model.cat ? 'five' : 'bow');
      yield seconds(0.5);
    }
    changeNeed(pet, 'joy', 7);
    holdPose(pet, 'sit');
    yield seconds(1);
  },
  paddle: function* (p, it) {
    const [x, z] = localPoint(it.o, 0, 0.29 + noseReach(p) * 0.96);
    walkTo(p, x, z);
    yield untilStill(p);
    setStatus(p, 'playing with the water');
    for (let i = 0; i < 7; i++) {
      holdPose(p, 'five', it.o.rotation.y + Math.PI);
      sound.splash();
      emitParticles('drop', vec3(it.o.position.x, 0.35, it.o.position.z + 0.1), 3, {
        z: 0.07,
        g: 3.5,
        vy: 1.1,
      });
      yield seconds(0.5);
    }
    p.shake = 0.7;
    changeNeed(p, 'joy', 8);
    changeNeed(p, 'clean', 3);
    yield seconds(1);
  },
};

export const action = (l, w, f) => ({
  l,
  w,
  f,
});

export const DEFAULT_ACTION_LABELS = {
  sofa: 'Lounge',
  chair: 'Lounge',
  bed: 'Settle in',
  bigbed: 'Lounge',
  cushion: 'Settle in',
  tent: 'Go inside',
  tower: ['Look up', 'Climb to the top'],
  plant: ['Sniff it', 'Nibble a leaf'],
  shelf: ['Sniff it', 'Climb on top'],
  fire: 'Warm up',
  tank: 'Watch the fish',
  post: ['Sniff it', 'Sharpen claws'],
  box: 'Hop in',
  pit: 'Dive in',
  perch: 'Look outside',
  table: ['Wag past it', 'Hop up'],
  basket: 'Find a toy',
  player: 'Play a record',
  fountain: 'Have a drink',
  wheel: 'Go for a run',
  slide: 'Go down it',
  tunnel2: 'Run through',
  litter: ['Sniff it', 'Use it'],
};

export const actionsFor = (it, p) =>
  (ACTIONS_BY_ITEM[it.k] || []).filter((a) => a.w === 2 || a.w === (p.model.cat ? 1 : 0));

export function openItemMenu(it) {
  if (!session.selectedPet) {
    return;
  }
  if (it.k === 'wardrobe') {
    return openCloset();
  }
  if (it.k === 'litter' && savedGame.lit) {
    return scoopLitter();
  }
  taps.openItem = it;
  sound.pop();
  drawTray();
  say(it.F.n + ': what should ' + session.selectedPet.data.name + ' do?');
}

export function drawItemMenu() {
  const it = taps.openItem;
  const p = session.selectedPet;
  const A = [];
  const u = DEFAULT_ACTION_LABELS[it.k];
  if (it.F.use) {
    A.push(
      createElement('button', u ? (Array.isArray(u) ? u[p.model.cat ? 1 : 0] : u) : 'Use it', () => {
        taps.openItem = null;
        useItem(session.selectedPet, it);
        drawTray();
      }),
    );
  }
  for (const a of actionsFor(it, p)) {
    A.push(
      createElement('button', a.l, () => {
        taps.openItem = null;
        performItemAction(session.selectedPet, it, a);
        drawTray();
      }),
    );
  }
  A.push(
    createElement('button', 'Back', () => {
      taps.openItem = null;
      sound.pop();
      drawTray();
    }),
  );
  return A;
}

export function performItemAction(p, it, a, auto) {
  useItem(p, it, auto, 0, ITEM_ACTIONS[a.f]);
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  RESTING_ACTIONS = [
    action('Take a nap', 2, 'nap'),
    action('Bounce', 2, 'bounce'),
    action('Make a nest', 2, 'nest'),
    action('Belly up', 2, 'back'),
  ];
  ACTIONS_BY_ITEM = {
    sofa: [...RESTING_ACTIONS, action('Peekaboo', 2, 'peek'), action('Scratch it', 1, 'claws')],
    chair: [...RESTING_ACTIONS, action('Peekaboo', 2, 'peek')],
    bed: [action('Take a nap', 2, 'nap'), action('Make a nest', 2, 'nest'), action('Belly up', 2, 'back')],
    bigbed: [...RESTING_ACTIONS, action('Peekaboo', 2, 'peek')],
    cushion: [
      action('Take a nap', 2, 'nap'),
      action('Make a nest', 2, 'nest'),
      action('Belly up', 2, 'back'),
    ],
    tent: [
      action('Take a nap', 2, 'nap'),
      action('Make a nest', 2, 'nest'),
      action('Surprise!', 2, 'popout'),
    ],
    tower: [
      action('Bat the pompom', 1, 'bat'),
      action('Race up and down', 1, 'race'),
      action('Superhero jump', 1, 'dive'),
      action('Secret den', 1, 'under'),
      action('Scratch the post', 1, 'claws'),
      action('Bark at the top', 0, 'woof'),
      action('Sniff all over', 0, 'sniffit'),
    ],
    plant: [action('Dig in the pot', 2, 'pot'), action('Hide behind it', 2, 'peek')],
    shelf: [action('Push a book off', 1, 'knock'), action('Sniff the books', 0, 'sniffit')],
    fire: [action('Toast their belly', 2, 'toast')],
    tank: [action('Go fishing', 2, 'fish')],
    post: [action('Sniff all over', 0, 'sniffit')],
    box: [action('Surprise!', 2, 'popout'), action('Take a nap', 2, 'nap'), action('Shred it', 2, 'shred')],
    pit: [],
    perch: [action('Talk to the birds', 2, 'birds'), action('Take a nap', 2, 'nap')],
    table: [action('Sniff all over', 2, 'sniffit')],
    basket: [action('Tidy up the toys', 2, 'tidy')],
    player: [],
    fountain: [action('Play with the water', 2, 'paddle')],
    wheel: [],
    slide: [],
    tunnel2: [],
    litter: [],
    clock: [action('Watch it tick', 2, 'tick')],
    lamp: [action('Chase the shadow', 2, 'glow')],
  };
}
