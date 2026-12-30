/**
 * The regulars
 */
import { sound } from '../../audio/sound-effects.js';
import { extendMethod } from '../../core/extensible.js';
import { chancePerFrame, clamp, ease, lerp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { cylinder, group, sphere } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { changeNeed, pets, say } from '../../game/session.js';
import { blocked, findRoute, freeCell, hasClearLine, walkableBounds } from '../../house/pathfinding.js';
import { petsHere } from '../../house/travel.js';
import { tapPet } from '../../input/tap-targets.js';
import { REGULARS, guests, inviteGuests } from '../../outings/destinations.js';
import { PARK_MARKINGS } from '../../outings/park.js';
import { isOffGround, stageNow, startMeeting } from '../behavior/decisions.js';
import { SOLO_HABITS, angleTo, mouthAt, playSolo, setStatus } from '../behavior/furniture-use.js';
import { seniorAmount } from '../growth/life-stages.js';
import { freeSpot } from '../movement/personal-space.js';
import { driveOf } from '../personality/breed-drives.js';
import { ensureNature } from '../personality/nature.js';
import { naturalChoices } from '../personality/persona-habits.js';
import { Pet } from '../pet.js';
import { NATURAL_SCENES, PAIR_SCENE_TEXT } from './chemistry.js';
import { approachPolitely, directionTo } from './meetings.js';
import { policeAlone } from './police-alone.js';
import { PAIR_MENU, PAIR_SCENES, bondKey, isPetFree, midpoint, noseReach } from './together.js';
import { savedGame } from '../../save/game-save.js';
import {
  finishScript,
  holdPose,
  playScript,
  scripts,
  untilStill,
  walkTo,
} from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { graphics } from '../../state/graphics.js';
import { outing } from '../../state/outing.js';
import { session } from '../../state/session.js';
import { taps } from '../../state/taps.js';
import { drawTray } from '../../ui/toolbar.js';

export const PLAY_STYLES = {
  gRex: [
    'is a wrestler with very good manners',
    {
      tussle: 2.4,
      romp: 0.8,
      stickp: 1.2,
      sniffp: 0.6,
    },
  ],
  gBella: [
    'says hello to everybody, twice',
    {
      tussle: 0.6,
      romp: 1,
      stickp: 1,
      sniffp: 1.6,
    },
  ],
  gZiggy: [
    'wants to be chased. Always',
    {
      tussle: 0.8,
      romp: 2.6,
      stickp: 0.8,
      sniffp: 0.5,
    },
  ],
  gDuke: [
    'runs for the joy of it',
    {
      tussle: 0.7,
      romp: 2.1,
      stickp: 1.2,
      sniffp: 0.7,
    },
  ],
  gPeach: [
    'prefers a stroll and a good sniff',
    {
      tussle: 0.3,
      romp: 0.7,
      stickp: 0.5,
      sniffp: 2.4,
    },
  ],
  gMoose: [
    'is an old gentleman who never lets go of a stick',
    {
      tussle: 0.5,
      romp: 0.35,
      stickp: 2.6,
      sniffp: 1.8,
    },
  ],
};

export const playStyleOf = (p, k) => (PLAY_STYLES[p.data.id] ? PLAY_STYLES[p.data.id][1][k] || 1 : 1);
export const changeBond = (a, b) => savedGame.bond[bondKey(a, b)] || 0;

export const gatherCrew = (p, n) =>
  petsHere()
    .filter((other) => other !== p && other.root.visible && !(other.activity === 'bath'))
    .sort(
      (petA, petB) =>
        (petB.isVisitor ? 1 : 0) - (petA.isVisitor ? 1 : 0) || changeBond(p, petB) - changeBond(p, petA),
    )
    .slice(0, n)
    .map((q) => {
      const s = playScript(
        [q],
        (function* () {
          for (;;) {
            yield seconds(0.5);
          }
        })(),
      );
      s.key = 'crew';
      return {
        q,
        s,
      };
    });

export const releaseCrew = (C) => {
  for (const c of C) {
    c.q.free = false;
    c.q.forcedSpeed = 0;
    finishScript(c.s);
  }
};

export const pantFor = (p) => {
  if (chancePerFrame(0.05)) {
    p.open(0.22);
  }
};

export const setPlaySpeed = (pet) =>
  lerp(1, pet.root.scale.x, 0.5) * driveOf(pet.data).sp * (1 - 0.3 * seniorAmount(pet.data));

export /* steer round benches and trees instead of into them */
function runToward(pet, x, z, f, wob = 0) {
  pet.activity = 'do';
  pet.pose = 'stand';
  pet.fast = f > 1.3;
  pet.t = 99;
  pet.rsT = (pet.rsT || 0) - clock.frameSeconds;
  if (pet.rsT < 0 || !pet.rsP) {
    pet.rsT = 0.28;
    pet.rsP = findRoute(pet.pos.x, pet.pos.z, x, z);
  }
  const q = pet.rsP.length > 1 ? pet.rsP[0] : [x, z];
  pet.wantYaw = Math.atan2(q[0] - pet.pos.x, q[1] - pet.pos.z) + wob;
  pet.forcedSpeed = f;
}

export const distanceBetween = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);

export const cuddleUp = (petA, petB, e = 0.05, t = 0.3) => {
  const r = noseReach(petA) + noseReach(petB) + e;
  const k = directionTo(petA, petB);
  const q = freeCell(petA.pos.x + k[0] * r, petA.pos.z + k[1] * r);
  petB.nudge(q[0], q[1], t);
  petA.wantYaw = angleTo(petA, petB.pos);
  petB.wantYaw = angleTo(petB, petA.pos);
};

export const playBowTo = (a, b, v = 1) => {
  holdPose(a, a.model.cat ? 'crouch' : 'bow', angleTo(a, b.pos), b.headPos());
  a.wiggleTimer = 0.7;
  if (v && chance(0.6)) {
    a.open(0.3);
    sound.voice(a);
  }
};

export /* chase: they invite, bolt, cut corners, get caught, stop dead, then swap over */
function* romp(petA, petB) {
  const B = walkableBounds();
  let run = petA;
  let it = petB;
  const n = 2 + ((Math.random() * 2) | 0);
  let last = '';
  if (distanceBetween(petA, petB) > 2.4) {
    const k = directionTo(petB, petA);
    const q = freeCell(petB.pos.x + k[0] * 1.35, petB.pos.z + k[1] * 1.35);
    walkTo(petA, q[0], q[1], true);
    petB.look = petA.headPos();
    yield untilStill(petA);
  }
  playBowTo(petA, petB);
  holdPose(petB, 'stand', angleTo(petB, petA.pos), petA.headPos());
  petB.wag = 0.9;
  yield seconds(0.8);
  playBowTo(petB, petA, 0);
  yield seconds(0.5);
  setStatus(petA, 'playing chase');
  setStatus(petB, 'playing chase');
  for (let r = 0; r < n; r++) {
    const base = Math.min(setPlaySpeed(run), setPlaySpeed(it));
    const w = [0, 0];
    const pickW = () => {
      let bs = -9;
      for (let i = 0; i < 10; i++) {
        const x = clamp(run.pos.x + randomBetween(5, -5), B.x0 + 0.5, B.x1 - 0.5);
        const z = randomBetween(B.z1 - 0.35, B.z0 + 0.45);
        if (blocked(x, z)) {
          continue;
        }
        const dx = x - run.pos.x;
        const dz = z - run.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.4) {
          continue;
        }
        const k = directionTo(it, run);
        const s =
          (dx * k[0] + dz * k[1]) / d +
          Math.min(d, 4) * 0.18 +
          (hasClearLine(run.pos.x, run.pos.z, x, z) ? 0.5 : 0);
        if (s > bs) {
          bs = s;
          w[0] = x;
          w[1] = z;
        }
      }
      run.rsP = null;
    };
    pickW();
    run.look = it.look = null;
    let got = 0;
    for (let t = 0; t < 6.4; t += clock.frameSeconds) {
      const d = distanceBetween(run, it);
      if (Math.hypot(w[0] - run.pos.x, w[1] - run.pos.z) < 0.75 || (d < 1 && chancePerFrame(0.03))) {
        pickW();
      }
      runToward(
        run,
        w[0],
        w[1],
        (((t < 0.35 ? 1.4 : 2.55) * base) / setPlaySpeed(run)) * (d > 2.6 ? 0.82 : 1),
        Math.sin(t * 3.1 + r) * 0.22,
      );
      if (t > 0.45) {
        const lead = clamp(d * 0.28, 0, 0.7);
        runToward(
          it,
          run.pos.x + Math.sin(run.yaw) * lead,
          run.pos.z + Math.cos(run.yaw) * lead,
          ((d > 1.7 ? 2.95 : 2.62) * base) / setPlaySpeed(it),
        );
      } else {
        holdPose(it, 'crouch', angleTo(it, run.pos));
      }
      if (chancePerFrame(0.012)) {
        sound.voice(it);
      }
      if (t > 1.7 && d < (noseReach(petA) + noseReach(petB)) * 0.85 + 0.16) {
        got = 1;
        break;
      }
      yield seconds(0);
    }
    run.forcedSpeed = it.forcedSpeed = 0;
    holdPose(run, 'stand');
    holdPose(it, 'stand');
    yield seconds(0.18);
    if (got) {
      emitParticles('star', midpoint(run, it, 0.5), 3);
      const u = Math.random();
      if (u < 0.4 && !run.model.cat) {
        holdPose(run, 'lie', angleTo(run, it.pos), null);
        yield seconds(0.5);
        run.sideRollAngle = 2.7;
        run.delight = 0.7;
        cuddleUp(run, it, 0.1);
        holdPose(it, 'snoop', angleTo(it, run.pos), run.headPos());
        for (let i = 0; i < 4; i++) {
          it.open(0.2);
          run.wiggleTimer = 0.4;
          it.wag = 0.9;
          yield seconds(0.4);
        }
        run.sideRollAngle = 0;
        holdPose(it, 'bow');
        yield seconds(0.8);
        holdPose(run, 'stand');
        run.shake2 = 0.6;
        yield seconds(0.6);
        last = it.data.name + ' caught ' + run.data.name + ', who flopped over laughing.';
      } else if (u < 0.72 && !run.model.cat && !it.model.cat) {
        cuddleUp(run, it, -0.02);
        for (const pet of [run, it]) {
          holdPose(pet, 'reach', null, (pet === run ? it : run).headPos());
          pet.open(0.4);
          pet.headTiltTimer = 0.5;
          pet.headTiltAngle = pet === run ? 0.35 : -0.35;
        }
        yield seconds(0.75);
        holdPose(run, 'stand');
        holdPose(it, 'bow');
        yield seconds(0.4);
        last = 'Caught! ' + it.data.name + ' and ' + run.data.name + ' called it a draw.';
      } else {
        holdPose(run, 'bow', angleTo(run, it.pos), it.headPos());
        run.spinT = 1;
        yield seconds(1);
        last = it.data.name + ' tagged ' + run.data.name + '.';
      }
    } else {
      holdPose(run, 'bow', angleTo(run, it.pos), it.headPos());
      holdPose(it, 'stand', angleTo(it, run.pos), run.headPos());
      run.open(0.3);
      sound.voice(run);
      yield seconds(0.7);
      last = run.data.name + ' got away, then came back to be chased again.';
    }
    /* everyone freezes for a breath. That is how dogs keep it friendly */
    if (r < n - 1) {
      for (const [p, o] of [
        [run, it],
        [it, run],
      ]) {
        holdPose(p, 'stand', angleTo(p, o.pos), o.headPos());
      }
      for (let t = 0; t < randomBetween(1.3, 0.7); t += clock.frameSeconds) {
        pantFor(run);
        pantFor(it);
        yield seconds(0);
      }
      [run, it] = [it, run];
      playBowTo(run, it, chance(0.6));
      yield seconds(0.45);
    }
  }
  for (const pet of [petA, petB]) {
    holdPose(
      pet,
      pet.model.cat ? 'groom' : pick(['lie', 'sploot', 'sit']),
      pet.yaw + randomBetween(0.5, -0.5),
      null,
    );
    pet.delight = 0.6;
    changeNeed(pet, 'energy', -3);
  }
  for (let t = 0; t < 2.4; t += clock.frameSeconds) {
    pantFor(petA);
    pantFor(petB);
    yield seconds(0);
  }
  return last + ' ' + petA.data.name + ' and ' + petB.data.name + ' are puffed out.';
}

export /* one long stick, two proud dogs */
const PLAY_LOOKS = () => {
  const m = wood('#8a6242');
  const s = cylinder(0.03, 0.037, 1, m, 0, 0, 0, 10);
  for (const [y, r] of [
    [0.22, 0.7],
    [-0.3, -0.8],
  ]) {
    const t = cylinder(0.007, 0.011, 0.14, m, 0.045, y, 0, 6);
    t.rotation.z = -r;
    s.add(t);
  }
  s.add(sphere(0.03, fabric('#7fa653'), 0, 0.36, 0.012, 1, 1.4, 0.5, 8));
  s.traverse((o) => {
    o.castShadow = true;
  });
  return group(s);
};

export function* climbMound(pet) {
  const q = freeCell(PARK_MARKINGS.x + (pet.pos.x > PARK_MARKINGS.x ? 1.15 : -1.15), PARK_MARKINGS.z + 0.3);
  walkTo(pet, q[0], q[1], !seniorAmount(pet.data));
  yield untilStill(pet);
  pet.free = true;
  pet.leap(PARK_MARKINGS.x, PARK_MARKINGS.y, PARK_MARKINGS.z);
  yield () => !pet.leapArc;
}

export function* leaveMound(pet) {
  const q = freeCell(PARK_MARKINGS.x + 1.25, PARK_MARKINGS.z + 0.35);
  pet.leap(q[0], 0, q[1]);
  yield () => !pet.leapArc;
  pet.free = false;
}

export /* arriving: the gang comes over, takes turns, and somebody asks to play */
function welcomePack() {
  const pet = session.selectedPet;
  if (!pet || pet.script || (!isPetFree(pet) && pet.activity !== 'walk')) {
    return;
  }
  const G = guests
    .filter(isPetFree)
    .sort((a, b) => changeBond(pet, b) - changeBond(pet, a))
    .slice(0, 3);
  if (!G.length) {
    return;
  }
  const f = G[0];
  const old = changeBond(pet, f) >= 2;
  playScript(
    [pet, ...G],
    (function* () {
      holdPose(pet, pet.model.cat ? 'sit' : 'stand', null, f.headPos());
      pet.wag = 0.7;
      say(
        old
          ? f.data.name + ' remembers ' + pet.data.name + ' and is already running!'
          : 'Here come the regulars to meet ' + pet.data.name + '.',
      );
      f.open(0.3);
      sound.voice(f);
      const r = (i) => noseReach(pet) + noseReach(G[i]) + (pet.model.cat ? 0.75 : 0.14);
      const A = [pet.yaw, pet.yaw + 2.1, pet.yaw - 2.1];
      for (const [i, g] of G.entries()) {
        const q = freeCell(
          pet.pos.x + Math.sin(A[i]) * (r(i) + 0.3),
          pet.pos.z + Math.cos(A[i]) * (r(i) + 0.3),
        );
        walkTo(g, q[0], q[1], i === 0 || g.data.id !== 'gMoose');
        yield seconds(0.35);
      }
      yield untilStill(...G);
      for (const g of G) {
        holdPose(g, pet.model.cat ? 'sit' : 'snoop', angleTo(g, pet.pos), pet.headPos());
        g.wag = 0.8;
      }
      yield seconds(0.5);
      if (pet.model.cat) {
        holdPose(pet, 'arch', null, f.headPos());
        yield seconds(0.9);
        holdPose(f, 'lie', null, pet.headPos());
        yield seconds(1);
        holdPose(pet, 'sit');
        pet.slowBlink();
        yield seconds(1.2);
        say('Everybody sat down and waited until ' + pet.data.name + ' was ready. Good manners all round.');
        return;
      }
      for (const g of G) {
        pet.wantYaw = angleTo(pet, g.pos);
        holdPose(pet, 'snoop', angleTo(pet, g.pos), null);
        holdPose(g, 'sniff', angleTo(g, pet.pos), null);
        pet.wag = g.wag = 0.85;
        yield seconds(0.95);
        holdPose(g, 'stand', null, pet.headPos());
      }
      for (const g of G.slice(1)) {
        holdPose(g, 'sit', null, pet.headPos());
      }
      playBowTo(f, pet);
      pet.look = f.headPos();
      yield seconds(0.7);
      emitParticles('heart', midpoint(pet, f), old ? 4 : 2);
      if (old) {
        f.spinT = 1;
        f.delight = 1;
        yield seconds(1);
      }
      holdPose(pet, 'bow', angleTo(pet, f.pos), f.headPos());
      yield seconds(0.7);
      savedGame.bond[bondKey(pet, f)] = changeBond(pet, f) + 0.4;
      changeNeed(pet, 'joy', 6);
      say(f.data.name + ' ' + (PLAY_STYLES[f.data.id] || ['wants to play'])[0] + '.');
      yield seconds(0.4);
    })(),
    () => {
      setTimeout(() => {
        if (
          session.outingKey === 'park' &&
          session.place === 'yard' &&
          isPetFree(pet) &&
          isPetFree(f) &&
          !pet.model.cat &&
          !session.gameButtons &&
          !stageNow()
        ) {
          startMeeting(
            playStyleOf(f, 'romp') >= 1
              ? 'romp'
              : playStyleOf(f, 'tussle') > 1.5
                ? 'tussle'
                : playStyleOf(f, 'stickp') > playStyleOf(f, 'sniffp')
                  ? 'stickp'
                  : 'sniffp',
            f,
            pet,
          );
        }
      }, 250);
    },
  ).key = 'pal';
}
/* tap a regular */

/** Runs once at start-up, in the order listed in app/features.js. */

/* tap a regular */

/** Runs once at start-up, in the order listed in app/features.js. */
function extendInviteGuests(base) {
  return function () {
    base();
    if (session.outingKey !== 'park' || session.place !== 'yard') {
      return;
    }
    const day = Math.floor(Date.now() / 864e5);
    const want = clamp(
      7 - petsHere().filter((pet) => !pet.isVisitor).length,
      2,
      graphics.qualityReduction ? 3 : 4,
    );
    while (guests.length > want) {
      const g = guests.pop();
      g.remove();
      pets.splice(pets.indexOf(g), 1);
    }
    while (guests.length && guests.length < want) {
      const r = [...Array(6)]
        .map((_, i) => REGULARS[(day * 2 + i) % 6])
        .find((r) => !guests.some((g) => g.data.id === r.id));
      if (!r) {
        break;
      }
      const d = JSON.parse(JSON.stringify(r));
      Object.assign(d, {
        food: 90,
        water: 90,
        clean: 85,
        joy: 75,
        energy: 95,
        wear: {
          neck: {
            id: 'bandana',
            c: 2,
          },
        },
        tr: {},
        loc: session.outingKey,
      });
      ensureNature(d);
      d.per.social = 0.9;
      d.per.play = 0.8;
      const pet = new Pet(d);
      pet.isVisitor = true;
      pet.loc = session.outingKey;
      pet.lab = '';
      scene.add(pet.root);
      pet.ground();
      pets.push(pet);
      guests.push(pet);
    }
    guests.forEach((pet, i) => {
      const q = freeSpot(pet, [-3.2, 3, -1, 4.6][i], [-1.2, -0.8, -2, 1.4][i]);
      pet.pos.set(q[0], 0, q[1]);
      pet.yaw = pet.wantYaw = randomBetween(3, -3);
      pet.ground();
      pet.set('idle', {
        t: randomBetween(5, 3),
        pose: pick(['stand', 'sit', 'sniff']),
      });
    });
    outing.parkTimer = 2.6;
    outing.parkGreetings = 0;
    drawTray();
  };
}

function extendTussle(base) {
  return function* (petA, petB) {
    if (petA.model.cat || petB.model.cat) {
      return yield* base(petA, petB);
    }
    setStatus(petA, 'wrestling');
    setStatus(petB, 'wrestling');
    yield* approachPolitely(petA, petB, 0.06);
    playBowTo(petA, petB);
    yield seconds(0.7);
    playBowTo(petB, petA, 0);
    yield seconds(0.55);
    const sa = petA.root.scale.x * petA.model.H;
    const sb = petB.root.scale.x * petB.model.H;
    const big = sa / sb > 1.35 ? petA : sb / sa > 1.35 ? petB : null;
    let x = petA;
    let y = petB;
    let pins = 0;
    const L = ['rear', 'jaw', 'hip', 'pin', 'still', 'jaw', 'rear', 'pin'].slice(
      0,
      6 + ((Math.random() * 3) | 0),
    );
    if (chance(0.5)) {
      [L[0], L[2]] = [L[2], L[0]];
    }
    for (const m of L) {
      cuddleUp(x, y, 0.03, 0.28);
      if (m === 'rear') {
        for (const [p, o] of [
          [x, y],
          [y, x],
        ]) {
          holdPose(p, 'beg', null, o.headPos());
          p.open(0.5);
          p.wiggleTimer = 0.35;
        }
        cuddleUp(x, y, -0.1, 0.35);
        sound.tone(150, 115, 0.22, 'sawtooth', 0.045);
        yield seconds(0.8);
        holdPose(y, 'stand');
        holdPose(x, 'bow');
        yield seconds(0.4);
      } else if (m === 'jaw') {
        for (let i = 0; i < 3; i++) {
          for (const [pet, o, s] of [
            [x, y, 1],
            [y, x, -1],
          ]) {
            holdPose(pet, i % 2 ? 'snoop' : 'reach', null, o.headPos());
            pet.open(0.28);
            pet.headTiltTimer = 0.4;
            pet.headTiltAngle = s * (i % 2 ? 0.42 : -0.36);
            pet.wag = 0.8;
          }
          const k = directionTo(x, y);
          const e = i % 2 ? 0.09 : -0.09;
          x.nudge(x.pos.x + k[0] * e, x.pos.z + k[1] * e, 0.25);
          y.nudge(y.pos.x + k[0] * e, y.pos.z + k[1] * e, 0.25);
          if (chance(0.4)) {
            sound.tone(randomBetween(170, 130), 110, 0.16, 'sawtooth', 0.04);
          }
          yield seconds(0.42);
        }
      } else if (m === 'hip') {
        holdPose(x, 'stand', angleTo(x, y.pos) + 1.45, null);
        yield seconds(0.42);
        const k = directionTo(x, y);
        const q = freeCell(y.pos.x + k[0] * 0.3, y.pos.z + k[1] * 0.3);
        x.nudge(x.pos.x + k[0] * 0.2, x.pos.z + k[1] * 0.2, 0.18);
        yield seconds(0.14);
        y.nudge(q[0], q[1], 0.3);
        y.headTiltTimer = 0.6;
        y.headTiltAngle = 0.4;
        y.hop(0.1);
        sound.pop();
        emitParticles('star', midpoint(x, y, 0.45), 2);
        yield seconds(0.45);
        holdPose(x, 'bow', angleTo(x, y.pos), y.headPos());
        x.delight = 0.5;
        yield seconds(0.5);
      } else if (m === 'pin') {
        const lo = big && pins === 0 ? big : y;
        const hi = lo === x ? y : x;
        holdPose(lo, 'lie', null, null);
        yield seconds(0.5);
        lo.sideRollAngle = 2.75;
        hi.tw = 0.2;
        holdPose(hi, 'snoop', angleTo(hi, lo.pos), lo.headPos());
        yield seconds(0.5);
        for (let i = 0; i < 4; i++) {
          hi.open(0.22);
          lo.open(0.25);
          lo.wiggleTimer = 0.5;
          hi.wag = 0.9;
          yield seconds(0.38);
        }
        pins++;
        holdPose(hi, 'stand');
        lo.sideRollAngle = 0;
        yield seconds(0.7);
        holdPose(lo, 'stand');
        yield seconds(0.25);
      } else {
        for (const [p, o] of [
          [x, y],
          [y, x],
        ]) {
          holdPose(p, 'stand', null, o.headPos());
        }
        yield seconds(0.75);
        playBowTo(y, x);
        yield seconds(0.55);
      }
      [x, y] = [y, x];
    }
    for (const p of [petA, petB]) {
      holdPose(p, 'stand', p.yaw + (p === petA ? 0.8 : -0.8), null);
      p.shake = 0.7;
    }
    yield seconds(1);
    emitParticles('heart', midpoint(petA, petB), 2);
    holdPose(petA, 'sit');
    holdPose(petB, 'lie');
    for (let t = 0; t < 1.4; t += clock.frameSeconds) {
      pantFor(petA);
      pantFor(petB);
      yield seconds(0);
    }
    return big
      ? big.data.name + ' rolled over so ' + (big === petA ? petB : petA).data.name + ' could win. Good dog.'
      : petA.data.name + ' and ' + petB.data.name + ' wrestled, took turns losing, and shook it off.';
  };
}

const moreSoloHabits = {
  police: policeAlone,
  *sipf(p) {
    const q = freeCell(6.95 + (p.pos.x > 6.95 ? 0.62 : -0.62), -2.05);
    walkTo(p, q[0], q[1]);
    yield untilStill(p);
    setStatus(p, 'having a drink');
    holdPose(
      p,
      'eat',
      angleTo(p, {
        x: 6.95,
        z: -2.6,
      }),
      null,
    );
    for (let i = 0; i < 6; i++) {
      emitParticles('drop', vec3(lerp(p.pos.x, 6.95, 0.7), 0.36, -2.45), 1, {
        z: 0.05,
        g: 3,
        vy: 0.7,
      });
      if (i % 2 && p === session.selectedPet) {
        sound.splash();
      }
      yield seconds(0.45);
    }
    changeNeed(p, 'water', 22);
    holdPose(p, 'stand');
    p.shake2 = 0.3;
    yield seconds(0.6);
  },
  *barkup(pet) {
    holdPose(pet, 'stand', null, vec3(pet.pos.x > 0 ? -12 : 12, 1.2, -4));
    pet.open(0.35);
    sound.voice(pet);
    yield seconds(0.8);
    const o = petsHere()
      .filter((q) => q !== pet && !q.model.cat && isPetFree(q))
      .slice(0, 3);
    for (const other of o) {
      other.look = pet.headPos();
      setTimeout(
        () => {
          if (other.root.parent && isPetFree(other)) {
            other.open(0.3);
            sound.voice(other);
            other.headTiltTimer = 0.8;
            other.headTiltAngle = 0.25;
          }
        },
        randomBetween(900, 250),
      );
    }
    pet.open(0.35);
    sound.voice(pet);
    yield seconds(1.4);
    holdPose(pet, 'sit');
    yield seconds(1);
  },
  *moundp(p) {
    yield* climbMound(p);
    holdPose(p, 'sit', 0, null);
    setStatus(p, 'surveying the kingdom');
    yield randomBetween(6, 3.5);
    yield* leaveMound(p);
  },
};

function extendNaturalChoices(base) {
  return function (pet, add) {
    base(pet, add);
    if (
      session.place !== 'yard' ||
      session.outingKey !== 'park' ||
      pet.model.cat ||
      (pet.isVisitor ? ((pet.data.energy = Math.max(pet.data.energy, 70)), 0) : pet.data.energy < 32) ||
      stageNow() ||
      pet.isDozing
    ) {
      return;
    }
    const pl = (0.5 + pet.data.per.play) * (1 - 0.75 * seniorAmount(pet.data));
    const on = scripts.filter((s) => s.key === 'pal').length;
    if (on) {
      add(1.1 * pl, 'police', () => playSolo(pet, 'police'));
    }
    add(0.5, 'barkup', () => playSolo(pet, 'barkup'));
    add(pet.data.water < 75 || pet.isVisitor ? 0.5 : 0.2, 'sipf', () => playSolo(pet, 'sipf'));
    if (
      !petsHere().some(
        (q) => q !== pet && Math.hypot(q.pos.x - PARK_MARKINGS.x, q.pos.z - PARK_MARKINGS.z) < 1.6,
      )
    ) {
      add(0.35, 'moundp', () => playSolo(pet, 'moundp'));
    }
    if (on >= 2) {
      return;
    }
    for (const o of petsHere()) {
      if (o !== pet && !o.model.cat && isPetFree(o) && !isOffGround(o) && o.activity !== 'sleep') {
        for (const [k, w] of [
          ['romp', 1.5 * pl],
          ['tussle', 0.9 * pl],
          ['stickp', 0.65],
          ['sniffp', 0.75],
        ]) {
          add(w * 2.1 * playStyleOf(pet, k) ** 0.6 * playStyleOf(o, k) ** 0.6, k, () =>
            startMeeting(k, pet, o),
          );
        }
      }
    }
  };
}

function extendTapPet(base) {
  return function (other) {
    const r = base(other);
    if (
      r &&
      other.isVisitor &&
      session.outingKey === 'park' &&
      taps.openSpot &&
      taps.openSpot.a.length === 4
    ) {
      const act = (n, k) => [
        n,
        2,
        () => {
          for (const s of [...scripts]) {
            if (s.ps.includes(session.selectedPet) || s.ps.includes(other)) {
              finishScript(s);
            }
          }
          sound.pop();
          startMeeting(k, session.selectedPet, other);
        },
      ];
      taps.openSpot.a.push(act('Carry a big stick', 'stickp'), act('Sniffing walk', 'sniffp'));
      drawTray();
      if (PLAY_STYLES[other.data.id]) {
        say(other.data.name + ' ' + PLAY_STYLES[other.data.id][0] + '.');
      }
    }
    return r;
  };
}

export function setup() {
  inviteGuests.extend(extendInviteGuests);
  PAIR_SCENES.romp = romp;
  extendMethod(
    PAIR_SCENES,
    'chase',
    (base) =>
      function* (a, b) {
        return yield* session.place === 'yard' ? romp(a, b) : base(a, b);
      },
  );
  /* wrestling: rear up, jaw-spar, hip-check, pin, pause, swap. The bigger dog lets the little one win */
  extendMethod(PAIR_SCENES, 'tussle', extendTussle);
  /* one long stick, two proud dogs */
  PAIR_SCENES.stickp = function* (petA, petB) {
    const o = PLAY_LOOKS();
    const B = walkableBounds();
    const grab = (w, e) => {
      const A = mouthAt(petA);
      const C = w > 0 ? mouthAt(petB) : null;
      const k = vec3(Math.cos(petA.yaw), 0, -Math.sin(petA.yaw)).multiplyScalar(e);
      const d = C ? C.clone().sub(A) : k.clone();
      if (C && w < 1) {
        d.lerp(k, 1 - w);
      }
      const L = Math.max(0.55, d.length() + 0.5);
      o.position.copy(A).addScaledVector(d, 0.5);
      o.quaternion.setFromUnitVectors(vec3(0, 1, 0), d.clone().normalize());
      o.scale.set(1, L, 1);
    };
    setStatus(petA, 'showing off a stick');
    try {
      holdPose(petA, 'sniff');
      yield seconds(0.7);
      scene.add(o);
      holdPose(petA, 'stand');
      petA.delight = 0.6;
      const sd = 0.2 * (petA.root.scale.x + petB.root.scale.x) + 0.2;
      for (let t = 0; t < 0.6; t += clock.frameSeconds) {
        grab(0, 0.3);
        yield seconds(0);
      }
      const w = [
        petA.pos.x > 0
          ? clamp(petA.pos.x - 4.5, B.x0 + 1, B.x1 - 1)
          : clamp(petA.pos.x + 4.5, B.x0 + 1, B.x1 - 1),
        clamp(petA.pos.z, 0.2, 1.6),
      ];
      let on = 0;
      let s = 1;
      const base = Math.min(setPlaySpeed(petA), setPlaySpeed(petB));
      for (let leg = 0; leg < 3; leg++) {
        petA.rsP = null;
        for (let t = 0; t < 5.5; t += clock.frameSeconds) {
          const d = Math.hypot(w[0] - petA.pos.x, w[1] - petA.pos.z);
          if (d < 0.5) {
            break;
          }
          runToward(petA, w[0], w[1], (1.25 * base) / setPlaySpeed(petA));
          const tx = petA.pos.x + Math.cos(petA.yaw) * sd + Math.sin(petA.yaw) * 0.16;
          const tz = petA.pos.z - Math.sin(petA.yaw) * sd + Math.cos(petA.yaw) * 0.16;
          const e = Math.hypot(tx - petB.pos.x, tz - petB.pos.z);
          if (e > 0.35) {
            runToward(petB, tx, tz, (clamp(1.2 + e * 1.3, 1, 2.7) * base) / setPlaySpeed(petB));
          } else {
            petB.activity = 'do';
            petB.pose = 'stand';
            petB.wantYaw = petA.yaw;
            petB.forcedSpeed =
              clamp(
                petA.v +
                  ((tx - petB.pos.x) * Math.sin(petA.yaw) + (tz - petB.pos.z) * Math.cos(petA.yaw)) * 2,
                0.2,
                2,
              ) / Math.max(0.5, setPlaySpeed(petB));
            const k = ease(4, clock.frameSeconds);
            petB.pos.x = lerp(petB.pos.x, tx, k * 0.5);
            petB.pos.z = lerp(petB.pos.z, tz, k * 0.5);
          }
          on = clamp(on + (e < 0.5 ? 1 : -2) * clock.frameSeconds * 2.4, 0, 1);
          if (on >= 0.99 && s) {
            s = 0;
            setStatus(petB, 'helping with the stick');
            emitParticles('heart', midpoint(petA, petB), 2);
            petB.wag = 1;
          }
          grab(on, 0.3);
          if (chancePerFrame(0.01)) {
            emitParticles('note', petA.headPos().add(vec3(0, 0.2, 0)), 1, {
              z: 0.13,
            });
          }
          yield seconds(0);
        }
        w[0] = clamp(w[0] > 0 ? w[0] - randomBetween(6, 4) : w[0] + randomBetween(6, 4), B.x0 + 1, B.x1 - 1);
        w[1] = randomBetween(1.7, 0.1);
      }
      petA.forcedSpeed = petB.forcedSpeed = 0;
      for (const p of [petA, petB]) {
        holdPose(p, 'crouch', petA.yaw, null);
      }
      for (let t = 0; t < 1.8; t += clock.frameSeconds) {
        petA.wiggleTimer = petB.wiggleTimer = 0.25;
        grab(on, 0.3);
        if (chancePerFrame(0.03)) {
          sound.tone(150, 112, 0.16, 'sawtooth', 0.045);
        }
        yield seconds(0);
      }
      holdPose(petB, 'sit', angleTo(petB, petA.pos), petA.headPos());
      holdPose(petA, 'lie');
      for (let t = 0; t < 1.6; t += clock.frameSeconds) {
        grab(0, 0.3);
        on = 0;
        yield seconds(0);
      }
      holdPose(petA, 'gnaw');
      for (let t = 0; t < 1.4; t += clock.frameSeconds) {
        grab(0, 0.3);
        yield seconds(0);
      }
      return (
        petA.data.name +
        ' and ' +
        petB.data.name +
        ' carried one enormous stick, together, for no reason at all.'
      );
    } finally {
      scene.remove(o);
      o.traverse((q) => q.geometry && q.geometry.dispose());
    }
  };
  /* a sniffing walk, shoulder to shoulder */
  PAIR_SCENES.sniffp = function* (petA, petB) {
    setStatus(petA, 'reading the grass');
    setStatus(petB, 'reading the grass');
    for (let i = 0; i < 3; i++) {
      const q = freeSpot(
        petA,
        petA.pos.x + (petA.pos.x > 0 ? -1 : 1) * randomBetween(3, 1.4),
        randomBetween(1.7, -1.5),
      );
      walkTo(petA, q[0], q[1], false, 'sniff');
      yield seconds(0.5);
      const w = 0.2 * (petA.root.scale.x + petB.root.scale.x) + 0.18;
      const e = freeCell(q[0] + w * (petB.pos.x < q[0] ? -1 : 1), q[1] + 0.15);
      walkTo(petB, e[0], e[1], false, 'sniff');
      yield untilStill(petA);
      for (let t = 0; t < 2.2 && petB.activity === 'walk'; t += clock.frameSeconds) {
        yield seconds(0);
      }
      const T = {
        x: (petA.pos.x + petB.pos.x) / 2,
        z: Math.max(petA.pos.z, petB.pos.z) + 0.6,
      };
      for (const p of [petA, petB]) {
        holdPose(p, 'sniff', angleTo(p, T), null);
        p.wag = 0.4;
      }
      emitParticles('q', petA.headPos(), 1, {
        z: 0.14,
      });
      yield randomBetween(1.8, 1.1);
      if (i === 1) {
        for (const p of [petA, petB]) {
          holdPose(p, 'stand', null, vec3(p.pos.x > 0 ? -9 : 9, 1, -3));
        }
        petA.headTiltTimer = petB.headTiltTimer = 1;
        petA.headTiltAngle = 0.3;
        petB.headTiltAngle = -0.3;
        yield seconds(1.1);
      }
    }
    petA.look = petB.headPos();
    petB.look = petA.headPos();
    emitParticles('heart', midpoint(petA, petB), 2);
    yield seconds(0.9);
    return (
      petA.data.name + ' and ' + petB.data.name + ' sniffed every blade of grass between here and there.'
    );
  };
  PAIR_MENU.push(['stickp', 'Carry a big stick'], ['sniffp', 'Sniffing walk']);
  Object.assign(PAIR_SCENE_TEXT, {
    romp: 'A_ asked B_ to play chase',
    stickp: 'A_ found a very big stick, and B_ wants an end',
    sniffp: 'A_ and B_ are off on a sniffing walk',
  });
  for (const k of ['romp', 'stickp', 'sniffp']) {
    NATURAL_SCENES.add(k);
  }
  /* what the others do about it */
  Object.assign(SOLO_HABITS, moreSoloHabits);
  naturalChoices.extend(extendNaturalChoices);
  /* arriving: the gang comes over, takes turns, and somebody asks to play */
  /* tap a regular */
  tapPet.extend(extendTapPet);
}
