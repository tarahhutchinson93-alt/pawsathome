/**
 * Using the furniture
 */
import { DIG_FINDS } from '../../activities/home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { extensible } from '../../core/extensible.js';
import { lerp, pick, randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { HALF_PI, chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { changeNeed, say } from '../../game/session.js';
import { FURNITURE } from '../../house/furniture-catalog.js';
import { blocked, freeCell, navGrid } from '../../house/pathfinding.js';
import { currentPlaceKey, petsHere } from '../../house/travel.js';
import { batAtNothing } from './bat-at-nothing.js';
import { chewAlone } from './chew-alone.js';
import { climbCushionTowerOnFurniture } from './climb-cushion-tower-on-furniture.js';
import { goDownSlide } from './go-down-slide.js';
import { knockVase } from './knock-vase.js';
import { musicOnFurniture } from './music-on-furniture.js';
import { perchOnFurniture } from './perch-on-furniture.js';
import { plantOnFurniture } from './plant-on-furniture.js';
import { playWithPlush } from './play-with-plush.js';
import { postOnFurniture } from './post-on-furniture.js';
import { restOnFurniture } from './rest-on-furniture.js';
import { tankOnFurniture } from './tank-on-furniture.js';
import { tubeOnFurniture } from './tube-on-furniture.js';
import { wheelOnFurniture } from './wheel-on-furniture.js';
import { favoredItem } from '../personality/affinities.js';
import { discoverFavorite } from '../personality/nature.js';
import { startle } from '../personality/personas.js';
import { noticeQuirk, quirk } from '../personality/quirks.js';
import { noseReach } from '../social/together.js';
import { saveGame } from '../../save/game-save.js';
import {
  finishScript,
  holdPose,
  localPoint,
  playScript,
  scripts,
  stopPetScript,
  untilStill,
  walkTo,
} from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export const setStatus = (p, t) => {
  p.lab = t;
};

export function approach(it, side) {
  const F = it.F;
  const m = 0.42;
  const c = [
    [0, F.d / 2 + m],
    [-F.w / 2 - m, 0],
    [F.w / 2 + m, 0],
    [0, -F.d / 2 - m],
  ];
  if (side) {
    c.unshift(side);
  }
  for (const [x, z] of c) {
    const q = localPoint(it.o, x, z);
    if (
      !blocked(...q) &&
      q[0] > navGrid.b.x0 - 0.1 &&
      q[0] < navGrid.b.x1 + 0.1 &&
      q[1] > navGrid.b.z0 - 0.1 &&
      q[1] < navGrid.b.z1 + 0.1
    ) {
      return q;
    }
  }
  return freeCell(...localPoint(it.o, 0, F.d / 2 + m));
}

export const angleTo = (p, o) => Math.atan2(o.x - p.pos.x, o.z - p.pos.z);

export const climbOn = extensible(function* (pet, it, sx, sz, h) {
  const q = approach(it, [sx, it.F.d / 2 + 0.42]);
  for (let i = 0; i < 2; i++) {
    walkTo(pet, q[0], q[1], !pet.model.cat && chance(0.4));
    yield untilStill(pet);
    if (Math.hypot(pet.pos.x - q[0], pet.pos.z - q[1]) < 0.5) {
      break;
    }
  }
  const [x, z] = localPoint(it.o, sx, sz);
  if (Math.hypot(pet.pos.x - x, pet.pos.z - z) > 1.9) {
    holdPose(pet, 'sit');
    pet.headTiltTimer = 1.2;
    pet.headTiltAngle = 0.3;
    yield seconds(1.2);
    finishScript(pet.script);
    yield seconds(9);
  }
  pet.off0 = q;
  holdPose(
    pet,
    pet.model.cat ? 'crouch' : 'snoop',
    angleTo(pet, {
      x,
      z,
    }),
    vec3(x, h + 0.2, z),
  );
  yield pet.model.cat ? 0.65 : 0.3;
  pet.free = true;
  pet.leap(x, h, z);
  yield () => !pet.leapArc;
});

export function* climbOff(pet) {
  if (!pet.off0) {
    return;
  }
  let q = freeCell(...pet.off0);
  if (Math.hypot(q[0] - pet.pos.x, q[1] - pet.pos.z) > 1.9) {
    q = freeCell(pet.pos.x, pet.pos.z + 0.9);
  }
  pet.leap(q[0], 0, q[1]);
  yield () => !pet.leapArc;
  pet.free = false;
  pet.off0 = null;
}

export const restPose = (pet) => {
  const s = pet.model.cat
    ? ['curl', 'curl', 'sleep', 'side', 'loaf']
    : ['curl', 'sleep', 'side', 'side', pet.data.per.bold > 0.5 ? 'belly' : 'curl'];
  return pick(s);
};

export function* slumber(pet, max, yaw) {
  let o = restPose(pet);
  if (pet.model.cat) {
    holdPose(pet, 'knead', yaw, null);
    if (chance(0.5) && pet.loc === currentPlaceKey()) {
      sound.purr();
    }
    yield seconds(1.8);
  } else {
    holdPose(pet, 'sniff', null, null);
    const n = quirk(pet, 'spinner') ? 12 : 5;
    for (let i = 0; i < n; i++) {
      pet.wantYaw = pet.yaw + 1.5;
      yield seconds(0.42);
    }
    if (n > 9) {
      noticeQuirk(pet, 'spinner');
    }
    holdPose(pet, 'stand');
    pet.wantYaw = yaw;
    yield seconds(0.5);
  }
  holdPose(pet, 'lie', yaw, null);
  yield seconds(0.9);
  pet.yawn();
  yield seconds(1.7);
  pet.isDozing = true;
  setStatus(pet, 'napping');
  if (quirk(pet, 'upside')) {
    o = 'belly';
    noticeQuirk(pet, 'upside');
  }
  if (o === 'side' || o === 'belly') {
    holdPose(pet, 'lie');
    pet.sideRollAngle = o === 'side' ? 1.42 : 2.75;
  } else {
    holdPose(pet, o === 'loaf' ? 'loaf' : o);
  }
  let t = 0;
  while (t < max && (pet.data.energy < 96 || t < 9)) {
    yield seconds(1.4);
    t += 1.4;
    changeNeed(pet, 'energy', 3.4);
    if (pet.sideRollAngle === 0 || (pet.sideRollAngle == null && (o === 'side' || o === 'belly'))) {
      pet.sideRollAngle = o === 'side' ? 1.42 : 2.75;
    }
    if (chance(0.55)) {
      emitParticles('z', pet.headPos().add(vec3(0.1, 0.12, 0)), 1, {
        z: 0.17,
      });
    }
    if (chance(0.08)) {
      pet.tw = 0.25;
    }
    if (!pet.model.cat && chance(0.05)) {
      pet.wiggleTimer = 0.5;
    }
    if (pet.pat > 1.2) {
      pet.pat = 0;
      break;
    }
  }
  pet.isDozing = false;
  pet.sideRollAngle = 0;
  yield seconds(0.7);
  holdPose(pet, 'lie');
  pet.glanceTimer = 0;
  yield seconds(0.9);
  holdPose(pet, 'stretch');
  if (chance(0.6)) {
    pet.yawn();
  }
  yield seconds(1.7);
  setStatus(pet, '');
}

export const FURNITURE_USES = {
  rest: restOnFurniture,
  *boxy(p, it) {
    yield* FURNITURE_USES.rest(p, it);
  },
  tower: climbCushionTowerOnFurniture,
  *high(pet, it) {
    if (!pet.model.cat) {
      const a = approach(it);
      walkTo(pet, a[0], a[1], false, 'sniff');
      yield untilStill(pet);
      holdPose(pet, 'sniff', angleTo(pet, it.o.position));
      yield seconds(2);
      return;
    }
    yield* climbOn(pet, it, 0, 0.02, it.F.h);
    setStatus(pet, 'on top of the bookcase');
    holdPose(pet, 'sit', it.o.rotation.y);
    pet.glanceTimer = 0;
    yield seconds(4);
    holdPose(pet, 'loaf');
    yield randomBetween(14, 7);
    yield* climbOff(pet);
  },
  *fire(pet, it) {
    const s = randomBetween(0.5, -0.5);
    const [x, z] = localPoint(it.o, s, 1.25);
    walkTo(pet, x, z);
    yield untilStill(pet);
    checkFavoriteSpot(pet, 'fire');
    setStatus(pet, 'warming up by the fire');
    holdPose(pet, 'sit', it.o.rotation.y + Math.PI, vec3(it.o.position.x, 0.5, it.o.position.z));
    yield seconds(2.6);
    pet.yawn();
    yield seconds(1.8);
    yield* slumber(pet, randomBetween(44, 24), it.o.rotation.y + (s > 0 ? 1.3 : -1.3));
  },
  tank: tankOnFurniture,
  post: postOnFurniture,
  plant: plantOnFurniture,
  perch: perchOnFurniture,
  vase: knockVase,
  *basket(p, it) {
    const a = approach(it);
    walkTo(p, a[0], a[1], true);
    yield untilStill(p);
    holdPose(p, 'dig', angleTo(p, it.o.position));
    p.wiggleTimer = 0.9;
    sound.tone(200, 160, 0.08, 'triangle', 0.1);
    yield seconds(1);
    it.o.rotation.z = 0;
    const t = p.model.cat ? pick(['batty', 'plush']) : pick(['chew', 'plush', 'batty']);
    yield* SOLO_HABITS[t](p);
  },
  music: musicOnFurniture,
  *fount(p, it) {
    const [x, z] = localPoint(it.o, 0, 0.29 + noseReach(p) * 0.96);
    walkTo(p, x, z);
    yield untilStill(p);
    setStatus(p, 'having a drink');
    holdPose(p, 'eat', it.o.rotation.y + Math.PI, null);
    for (let i = 0; i < 8; i++) {
      sound.splash();
      emitParticles('drop', vec3(it.o.position.x, 0.3, it.o.position.z + 0.1), 1, {
        z: 0.06,
        g: 3,
      });
      changeNeed(p, 'water', 9);
      yield seconds(0.42);
    }
    holdPose(p, 'sit');
    yield seconds(0.8);
  },
  wheel: wheelOnFurniture,
  slide: goDownSlide,
  tube: tubeOnFurniture,
  *pit(pet, it) {
    yield* climbOn(pet, it, 0, 0, 0.07);
    const u = it.o.userData;
    setStatus(pet, 'in the ball pit');
    for (let i = 0; i < 7; i++) {
      u.stir = clock.now + 0.8;
      pet.wantYaw = randomBetween(3, -3);
      pet.pose = i % 3 === 1 ? 'bow' : 'stand';
      pet.hop(0.12);
      pet.delight = 0.6;
      emitParticles('star', vec3(pet.pos.x, 0.5, pet.pos.z), 1);
      sound.tone(randomBetween(500, 300), randomBetween(300, 200), 0.06, 'sine', 0.1);
      yield seconds(0.55);
    }
    holdPose(pet, 'lie');
    u.stir = clock.now + 0.6;
    pet.sideRollAngle = pet.model.cat ? 1.4 : 2.7;
    yield seconds(3);
    pet.sideRollAngle = 0;
    changeNeed(pet, 'joy', 11);
    yield seconds(0.8);
    u.stir = clock.now + 0.6;
    yield* climbOff(pet);
  },
};

export const checkFavoriteSpot = (p, k) => {
  if (p.data.fav.spot === k) {
    changeNeed(p, 'joy', 8);
    if (!p.data.found.spot && p === session.selectedPet) {
      discoverFavorite(p, 'spot', 'the ' + FURNITURE[k].n.toLowerCase());
    }
  }
};

export const chatter = (p) => {
  if (p.loc !== currentPlaceKey()) {
    return;
  }
  for (let i = 0; i < 7; i++) {
    setTimeout(() => {
      p.open(0.05);
      sound.tone(900, 760, 0.035, 'sawtooth', 0.05, 0, [1600, 2000, 1500]);
    }, i * 95);
  }
};

export function* toppleItem(pet, it, v) {
  if (it.vb > clock.now) {
    return;
  }
  it.vb = clock.now + 40;
  for (let t = 0; t < 1; t += clock.frameSeconds * 2.1429) {
    v.position.x += 0.9 * clock.frameSeconds;
    v.rotation.z = -t * 1.8;
    v.position.y = 0.745 - t * t * 0.7;
    yield seconds(0);
  }
  sound.tone(1600, 300, 0.16, 'square', 0.08);
  sound.tone(2200, 900, 0.1, 'triangle', 0.08, 0.03);
  emitParticles('drop', v.getWorldPosition(vec3(0, 0, 0)), 6, {
    z: 0.09,
    g: 4,
  });
  startle(it.o.position.x, it.o.position.z, pet);
  for (const other of petsHere()) {
    if (other !== pet && !other.script) {
      other.hop(0.12);
      other.look = other.lookAt = pet.headPos();
      other.glanceTimer = 2;
    }
  }
  setTimeout(() => {
    v.position.set(0.12, 0.745, 0.08);
    v.rotation.z = 0;
  }, 9000);
}
/* playing alone, with a real toy */

export /* playing alone, with a real toy */
function toyMesh(k) {
  let o;
  if (k === 'sock') {
    const m = fabric(pick(['#e98f6a', '#7fa8d8', '#e58aa5']));
    o = group(
      roundedBox(0.09, 0.2, 0.07, 0.03, m, 0, 0.05, 0),
      roundedBox(0.09, 0.08, 0.16, 0.03, m, 0, -0.05, 0.05),
      roundedBox(0.095, 0.04, 0.075, 0.02, fabric('#fffaf0'), 0, 0.14, 0),
    );
  } else if (k === 'stick') {
    const m = wood('#8a6242');
    o = group(cylinder(0.017, 0.022, 0.44, m), cylinder(0.01, 0.013, 0.13, m, 0.05, 0.07, 0));
    o.children[0].rotation.z = HALF_PI;
    o.children[1].rotation.z = -0.7;
  } else if (k === 'bone') {
    o = DIG_FINDS[0][1]();
    o.scale.setScalar(1.12);
  } else if (k === 'plush') {
    const c = pick(['#f0b04a', '#8fb7e0', '#f29ab0']);
    o = group(
      sphere(0.085, fabric(c), 0, 0, 0, 1, 0.85, 1.2),
      sphere(0.062, fabric(c), 0, 0.06, 0.09),
      sphere(0.026, fabric(c), 0.045, 0.115, 0.08),
      sphere(0.026, fabric(c), -0.045, 0.115, 0.08),
      sphere(0.01, matte('#2b2320'), 0.024, 0.07, 0.148, 1, 1, 1, 6),
      sphere(0.01, matte('#2b2320'), -0.024, 0.07, 0.148, 1, 1, 1, 6),
    );
  } else {
    o = sphere(0.085, fabric(pick(['#e0564c', '#5fa9d8', '#8e6fc9'])));
  }
  o.traverse((m) => {
    m.castShadow = true;
  });
  o.userData.s = o.scale.x;
  o.userData.k = k;
  o.userData.g = 0.01;
  o.scale.setScalar(0.001);
  toysOut.push(o);
  scene.add(o);
  return o;
}

export const toysOut = [];

export function toyStep(dt) {
  for (const o of [...toysOut]) {
    const u = o.userData;
    if (u.bye) {
      const fl = u.fl ?? 0.045;
      if (u.drop !== 0 && o.position.y > fl) {
        u.vy = (u.vy || 0) + 9 * dt;
        o.position.y = Math.max(fl, o.position.y - u.vy * dt);
        if (o.position.y === fl && u.vy > 1.2) {
          sound.tone(300, 180, 0.05, 'triangle', 0.05);
        }
        o.rotation.x *= 0.8;
        o.rotation.z *= 0.8;
        o.scale.setScalar(u.s * smoothstep(0, 1, u.g));
        continue;
      }
      u.lie = (u.lie ?? 2.2) - dt;
      if (u.lie > 0) {
        if (u.s !== 1.2) {
          o.scale.setScalar(u.s * smoothstep(0, 1, u.g));
        }
        continue;
      }
      u.g -= dt * 3.5;
      if (u.g <= 0) {
        scene.remove(o);
        toysOut.splice(toysOut.indexOf(o), 1);
        continue;
      }
    } else {
      u.g = Math.min(1, u.g + dt * 4);
    }
    o.scale.setScalar(u.s * smoothstep(0, 1, u.g));
  }
}

export const mouthAt = (pet) => {
  const h = vec3(0, 0, 0)
    .copy(pet.model.nose)
    .sub(vec3(...pet.model.B.head))
    .add(
      vec3(
        0,
        -pet.model.hs * (pet.model.cat ? 0.24 : 0.3) - pet.jaw * pet.model.hs * 0.08,
        -pet.model.hs * (pet.model.cat ? 0.02 : 0.1),
      ),
    );
  return pet.bones.head.localToWorld(h);
};

export /* held crosswise in the mouth, head low over the paws. k eases it up from wherever it was lying */
function restBone(p, o, q, r, k) {
  const m = mouthAt(p);
  const y = Math.max(p.pos.y + 0.04, m.y);
  o.position.set(lerp(q.x, m.x, k), lerp(q.y, y, k), lerp(q.z, m.z, k));
  const yw = p.yaw + p.lookYaw * 0.8;
  o.rotation.set(0, k < 1 ? lerp(r, yw, k) : yw, k * 0.12 * Math.sin(clock.now * 3.1));
}

export const SOLO_HABITS = {
  chew: chewAlone,
  plush: playWithPlush,
  batty: batAtNothing,
};

export const dropToy = (pet) => {
  if (pet.toy) {
    const u = pet.toy.userData;
    u.bye = 1;
    u.fl = (pet.pos.y > 0.05 ? pet.pos.y : 0) + (u.k === 'bone' ? 0.045 : 0.08);
    pet.toy = null;
  }
  if (pet.prop) {
    scene.remove(pet.prop);
    pet.prop = null;
  }
  if (pet.mnd) {
    Object.assign(pet.mnd.userData, {
      bye: 1,
      drop: 0,
      lie: 14,
      s: 1.2,
    });
    toysOut.push(pet.mnd);
    pet.mnd = null;
  }
  if (pet.hidI) {
    if (pet.hidI.busy === pet) {
      pet.hidI.busy = null;
    }
    pet.hidI = null;
  }
  pet.nest = false;
  pet.headShake = 0;
  pet.mill = 0;
  pet.ride = 0;
  pet.isDozing = false;
};

export const useItem = extensible(function (pet, it, auto, seat, gen) {
  if (!pet || pet.activity === 'bath') {
    return;
  }
  if (it.busy && it.busy.script && it.busy !== pet) {
    if (!(it.F.sp && it.F.sp.length > 1 && !it.busy2)) {
      if (!auto) {
        finishScript(it.busy.script);
      } else {
        return;
      }
    } else {
      seat = 1;
    }
  }
  if (!auto) {
    sound.pop();
    stopPetScript(pet);
    for (const s of [...scripts]) {
      if (s.stage) {
        finishScript(s);
      }
    }
  }
  if (seat) {
    it.busy2 = pet;
  } else {
    it.busy = pet;
  }
  const g0 = gen ? gen(pet, it) : FURNITURE_USES[it.F.use](pet, it, null, seat || 0);
  const s = playScript([pet], auto ? g0 : favoredItem(pet, g0, it.o.position, it.F.n), () => {
    dropToy(pet);
    if (it.busy === pet) {
      it.busy = null;
    }
    if (it.busy2 === pet) {
      it.busy2 = null;
    }
    saveGame();
  });
  s.key = 'item';
  s.item = it;
  if (!auto && !gen) {
    say(pet.data.name + ' is off to the ' + it.F.n.toLowerCase() + '.');
  }
});

export function playSolo(p, k) {
  const s = playScript([p], SOLO_HABITS[k](p), () => dropToy(p));
  s.key = 'solo';
}
