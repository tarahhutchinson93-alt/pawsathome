/**
 * Resting like the real thing
 */
import { sound } from '../../audio/sound-effects.js';
import { clamp, ease, lerp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { blocked, freeCell, walkableBounds } from '../../house/pathfinding.js';
import { currentPlaceKey, doorAt, petsHere } from '../../house/travel.js';
import { clearYaw } from './decisions.js';
import { SOLO_HABITS, angleTo, setStatus } from './furniture-use.js';
import { hoardAlone } from './hoard-alone.js';
import { singAlone } from './sing-alone.js';
import { tumbleAlone } from './tumble-alone.js';
import { wriggleAlone } from './wriggle-alone.js';
import { seniorAmount } from '../growth/life-stages.js';
import { freeSpot } from '../movement/personal-space.js';
import { angleToCamera, isPetHere, spotInFront } from '../personality/persona-habits.js';
import { noticeQuirk, quirk } from '../personality/quirks.js';
import { noseReach } from '../social/together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';

export /* somewhere with room to sprawl: not in the bowls, not on a friend */
function sprawl(p, rx = 1.6, rz = 0.9) {
  let best = null;
  let bs = -9;
  for (let i = 0; i < 14; i++) {
    const q = freeCell(
      clamp(p.pos.x + (i ? randomBetween(rx, -rx) : 0), walkableBounds().x0 + 0.5, walkableBounds().x1 - 0.5),
      clamp(p.pos.z + (i ? randomBetween(rz, -rz) : 0), walkableBounds().z0 + 0.4, 1.8),
    );
    let s = Math.min(
      1.2,
      props.bowls.visible
        ? Math.hypot(q[0] - props.bowls.position.x + 0.34, q[1] - props.bowls.position.z)
        : 9,
    );
    for (const o of petsHere()) {
      if (o !== p) {
        s = Math.min(s, Math.hypot(q[0] - o.pos.x, q[1] - o.pos.z));
      }
    }
    for (const [a, b] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.4],
      [0, -0.4],
    ]) {
      if (blocked(q[0] + a, q[1] + b)) {
        s -= 0.35;
      }
    }
    s -= i ? 0.12 : 0;
    if (s > bs) {
      bs = s;
      best = q;
    }
  }
  return best;
}

export function* settleDown(pet, o = {}) {
  const c = pet.model.cat;
  const ok = seniorAmount(pet.data);
  const n = quirk(pet, 'spinner') ? 3 : c ? 0 : chance(0.75) ? 1 + (chance(0.4) ? 1 : 0) : 0;
  pet.look = null;
  if (c) {
    holdPose(pet, 'sniff', null, null);
    yield seconds(0.7);
    if (chance(0.6)) {
      holdPose(pet, 'knead');
      if (pet.loc === currentPlaceKey()) {
        sound.purr();
      }
      yield seconds(1.8);
    }
  } else {
    holdPose(pet, 'sniff', null, null);
    yield seconds(0.8);
  }
  for (let i = 0; i < n * 4; i++) {
    pet.activity = 'do';
    pet.pose = c ? 'stand' : 'sniff';
    pet.wantYaw = pet.yaw + 1.55;
    yield 0.42 + ok * 0.25;
  }
  if (n > 2) {
    noticeQuirk(pet, 'spinner');
  }
  pet.wantYaw = o.yaw ?? clearYaw(pet, angleToCamera(pet) + randomBetween(1.3, -1.3));
  holdPose(pet, 'stand');
  yield seconds(0.3);
  if (ok > 0.2) {
    holdPose(pet, 'sit');
    yield 0.9 + ok;
  }
  holdPose(pet, c ? pick(['loaf', 'lie']) : 'lie');
  yield 1.3 + ok;
  if (quirk(pet, 'drama')) {
    pet.open(0.5);
    sound.tone(260, 120, 0.7, 'sine', 0.1);
    noticeQuirk(pet, 'drama');
  } else if (chance(0.4)) {
    pet.yawn();
  }
  yield seconds(0.8);
}
/* nobody lies perfectly still: they put their chin down, sprawl, flop on a side, then change their mind */

export /* nobody lies perfectly still: they put their chin down, sprawl, flop on a side, then change their mind */
function* lounge(pet, sec) {
  const c = pet.model.cat;
  const ok = seniorAmount(pet.data);
  let t = 0;
  let last = '';
  while (t < sec) {
    const L = c
      ? ['loaf', 'side', 'curl', 'chin', 'lie', 'twist']
      : ['lie', 'chin', 'side', 'chin', 'sploot', 'back'];
    const w = pick(L.filter((k) => k !== last && !(ok > 0.3 && (k === 'sploot' || k === 'back'))));
    last = w;
    const d = randomBetween(9, 5);
    if (w === 'side' || w === 'twist' || w === 'back') {
      holdPose(pet, 'lie', null, null);
      yield seconds(0.7);
      pet.sideRollAngle = w === 'side' ? 1.45 : w === 'twist' ? 2.15 : 2.85;
      pet.delight = w === 'back' ? 0.6 : 0;
      yield d;
      pet.sideRollAngle = 0;
      yield seconds(1.1);
    } else {
      holdPose(pet, w, null, null);
      yield d;
    }
    t += d + 1;
    if (chance(0.25)) {
      pet.slowBlink();
    }
    if (chance(0.15)) {
      pet.yawn();
    }
    if (pet.pat > 1.4) {
      break;
    }
  }
  holdPose(pet, 'lie');
  yield seconds(0.8);
}

/** Runs once at start-up, in the order listed in app/features.js. */
const moreSoloHabits = {
  *rest(p) {
    const q = sprawl(p);
    walkTo(p, q[0], q[1]);
    yield untilStill(p);
    setStatus(p, 'getting comfy');
    yield* settleDown(p);
    setStatus(p, 'resting');
    yield* lounge(p, randomBetween(26, 14));
    changeNeed(p, 'energy', 9);
    holdPose(p, 'stretch');
    yield 1.4 + seniorAmount(p.data);
    if (seniorAmount(p.data) > 0.2) {
      holdPose(p, 'stand');
      yield seconds(0.8);
    }
  },
  wriggle: wriggleAlone,
  tumble: tumbleAlone,
  *conk(pet) {
    setStatus(pet, 'fell asleep mid-play');
    holdPose(pet, 'sit');
    yield seconds(0.8);
    for (let i = 0; i < 3; i++) {
      pet.drowsyLid = 0.6;
      yield seconds(0.7);
      pet.drowsyLid = 0;
      yield seconds(0.4);
    }
    holdPose(pet, 'lie');
    yield seconds(0.9);
    holdPose(pet, 'sleep');
    pet.isDozing = true;
    for (let t = 0; t < randomBetween(16, 9); t += 1.5) {
      emitParticles('z', pet.headPos().add(vec3(0.1, 0.1, 0)), 1, {
        z: 0.15,
      });
      changeNeed(pet, 'energy', 5);
      yield seconds(1.5);
    }
    pet.isDozing = false;
    holdPose(pet, 'stretch');
    pet.yawn();
    yield seconds(1.6);
  },
  *ease(pet) {
    setStatus(pet, 'taking it slow');
    const q = sprawl(pet, 0.9, 0.6);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    holdPose(pet, 'stand');
    yield seconds(1.2);
    yield* settleDown(pet);
    if (isPetHere(pet) && chance(0.5)) {
      say(pet.data.name + ' lowers down carefully, with a long sigh.');
    }
    holdPose(pet, 'chin');
    for (let i = 0; i < randomBetween(9, 5); i++) {
      if (i % 3 === 0) {
        pet.slowBlink();
      }
      changeNeed(pet, 'energy', 2);
      yield seconds(1.8);
    }
    holdPose(pet, 'sit');
    yield seconds(1.4);
    holdPose(pet, 'stand');
    yield seconds(1);
    holdPose(pet, 'stretch');
    yield seconds(1.6);
  },
  *strut(p) {
    const b = walkableBounds();
    setStatus(p, 'patrolling the borders');
    for (const [x, z] of [
      [b.x0 + 0.4, -0.2],
      [-1, b.z0 + 0.3],
      [1.4, b.z0 + 0.3],
      [b.x1 - 0.4, 0.2],
    ]) {
      const q = freeCell(x, z);
      walkTo(p, q[0], q[1]);
      yield untilStill(p);
      holdPose(p, 'snoop');
      yield seconds(0.6);
      holdPose(p, 'stand', null, vec3(q[0] * 1.4, 0.6, q[1] - 1));
      yield seconds(0.8);
    }
    p.open(0.2);
    sound.voice(p);
    changeNeed(p, 'joy', 5);
    yield seconds(0.8);
  },
  *selfplay(pet) {
    setStatus(pet, 'playing with nothing at all');
    for (let i = 0; i < 3; i++) {
      const q = freeSpot(pet, pet.pos.x + randomBetween(1.3, -1.3), pet.pos.z + randomBetween(0.8, -0.8));
      const e = vec3(q[0], 0.05, q[1]);
      holdPose(pet, pet.model.cat ? 'crouch' : 'bow', angleTo(pet, e), e);
      pet.wiggleTimer = 0.7;
      yield seconds(0.8);
      pet.free = true;
      pet.leap(q[0], 0, q[1]);
      yield () => !pet.leapArc;
      pet.free = false;
      holdPose(pet, 'five');
      sound.pop();
      yield seconds(0.4);
    }
    pet.spinT = 1;
    yield seconds(1.1);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.delight = 0.8;
    changeNeed(pet, 'joy', 9);
    yield seconds(1);
  },
  *nod(pet) {
    setStatus(pet, 'nodding off');
    holdPose(pet, 'sit', angleToCamera(pet));
    for (let i = 0; i < 4; i++) {
      for (let t = 0; t < 1.6; t += clock.frameSeconds) {
        pet.drowsyLid = t * 0.9;
        pet.cur.hp = lerp(pet.cur.hp, 0.55, ease(1.4, clock.frameSeconds));
        yield seconds(0);
      }
      pet.drowsyLid = 0;
      pet.cur.hp = -0.15;
      pet.look = camera3d.position;
      yield seconds(0.5);
      pet.look = null;
    }
    holdPose(pet, 'lie');
    yield seconds(1);
    holdPose(pet, 'sleep');
    pet.isDozing = true;
    for (let i = 0; i < 7; i++) {
      emitParticles('z', pet.headPos().add(vec3(0.1, 0.1, 0)), 1, {
        z: 0.17,
      });
      changeNeed(pet, 'energy', 4);
      yield seconds(1.5);
    }
    pet.isDozing = false;
    holdPose(pet, 'stretch');
    yield seconds(1.4);
  },
  *snub(p) {
    const q = spotInFront(p);
    walkTo(p, q[0], q[1]);
    yield untilStill(p);
    setStatus(p, 'ignoring you, on purpose');
    holdPose(p, 'sit', angleToCamera(p) + Math.PI, null);
    for (let i = 0; i < 3; i++) {
      yield seconds(1.7);
      p.tw = 0.3;
      p.look = camera3d.position;
      yield seconds(0.5);
      p.look = null;
    }
    holdPose(p, 'groom', angleToCamera(p) + 2.2);
    if (isPetHere(p)) {
      say(p.data.name + ' came all the way over here to not look at you.');
    }
    yield seconds(3);
  },
  *bowlcheck(pet) {
    const x = props.bowls.position.x;
    const z = props.bowls.position.z;
    walkTo(pet, x, z - noseReach(pet) - 0.2);
    yield untilStill(pet);
    setStatus(pet, 'checking the bowl again');
    holdPose(pet, 'sniff', 0);
    yield seconds(1);
    for (let i = 0; i < 2; i++) {
      holdPose(pet, 'five', 0);
      yield seconds(0.35);
      sound.tone(1500, 1300, 0.12, 'triangle', 0.12);
      holdPose(pet, 'sit', 0, camera3d.position);
      yield seconds(0.7);
    }
    pet.open(0.4);
    sound.voice(pet);
    pet.headTiltTimer = 1.2;
    pet.headTiltAngle = 0.35;
    yield seconds(1.6);
  },
  sing: singAlone,
  hoard: hoardAlone,
  *stare(pet) {
    const b = walkableBounds();
    setStatus(pet, 'staring at nothing');
    const q = freeCell(randomBetween(b.x1, b.x0) * 0.7, b.z0 + 0.5);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    holdPose(pet, 'sit', clearYaw(pet, Math.PI), vec3(q[0], 1.2, b.z0 - 2));
    for (let i = 0; i < 4; i++) {
      yield seconds(1.6);
      if (i === 1) {
        pet.headTiltTimer = 1.2;
        pet.headTiltAngle = 0.4;
      }
      if (i === 2) {
        pet.open(0.15);
        if (pet.model.cat) {
          sound.trill(0.8);
        } else {
          sound.tone(170, 120, 0.3, 'sawtooth', 0.04);
        }
      }
    }
    noticeQuirk(pet, 'starer');
    yield seconds(0.6);
  },
  *door(pet) {
    const d = doorAt();
    const q = freeCell(d[0] - 0.35, d[1]);
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    setStatus(pet, 'waiting by the door');
    holdPose(pet, 'sit', Math.PI / 2);
    yield seconds(3);
    holdPose(pet, 'chin');
    yield seconds(5);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.delight = 0.5;
    noticeQuirk(pet, 'greeter');
    yield seconds(1.5);
  },
  *sunny(pet) {
    const q = freeSpot(pet, randomBetween(1.6, 0.4), randomBetween(0.3, -0.4));
    walkTo(pet, q[0], q[1]);
    yield untilStill(pet);
    setStatus(pet, 'soaking up the sun');
    yield* settleDown(pet);
    pet.sideRollAngle = 1.45;
    for (let i = 0; i < 6; i++) {
      pet.slowBlink();
      yield seconds(1.7);
    }
    noticeQuirk(pet, 'sun');
    pet.sideRollAngle = 0;
    yield seconds(1.2);
    changeNeed(pet, 'joy', 6);
    changeNeed(pet, 'energy', 8);
  },
};

export function setup() {
  Object.assign(SOLO_HABITS, moreSoloHabits);
}
