/**
 * Potty time
 */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { HALF_PI, chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { group, roundedBox, sphere } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, pets, raycaster, say } from '../../game/session.js';
import { FURNITURE } from '../../house/furniture-catalog.js';
import { buildNavGrid, walkableBounds } from '../../house/pathfinding.js';
import { buildRoom, settle } from '../../house/room-builder.js';
import { ROOM_SIZES } from '../../house/room-styles.js';
import { currentPlaceKey, doorAt, ownPets, visitPlace } from '../../house/travel.js';
import { clearYaw } from '../behavior/decisions.js';
import {
  FURNITURE_USES,
  SOLO_HABITS,
  angleTo,
  approach,
  climbOff,
  climbOn,
  playSolo,
  setStatus,
  useItem,
} from '../behavior/furniture-use.js';
import { takePottyBreak } from './take-potty-break.js';
import { stageOf } from '../growth/life-stages.js';
import { angleToCamera, isPetHere } from '../personality/persona-habits.js';
import { needDrain } from '../personality/personas.js';
import { isPetFree } from '../social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import {
  finishScript,
  holdPose,
  scripts,
  stopPetScript,
  untilStill,
  walkTo,
} from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';
import { setMenu } from '../../ui/toolbar.js';

export const messes = [];

export function leaveMess(k, x, z) {
  const o = new THREE.Group();
  if (k === 'pee') {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(0.19, 26),
      new THREE.MeshStandardMaterial({
        color: '#e9d77a',
        roughness: 0.1,
        transparent: true,
        opacity: 0.62,
      }),
    );
    m.rotation.x = -HALF_PI;
    m.scale.y = 0.75;
    m.position.y = 0.031;
    o.add(m);
  } else {
    const m = matte('#6b4428');
    o.add(
      sphere(0.062, m, 0, 0.03, 0, 1.15, 0.7, 1.15, 12),
      sphere(0.046, m, 0.004, 0.072, 0, 1.1, 0.7, 1.1, 12),
      sphere(0.028, m, -0.004, 0.104, 0, 1, 0.95, 1, 10),
    );
  }
  o.position.set(x, 0, z);
  o.traverse((m) => {
    m.castShadow = k !== 'pee';
  });
  scene.add(o);
  messes.push({
    o,
    k,
    loc: currentPlaceKey(),
    t: k === 'pee' && session.place === 'yard' ? 12 : 420,
  });
  if (messes.length > 8) {
    mopUp(messes[0], true);
  }
}

export function mopUp(m, q) {
  const i = messes.indexOf(m);
  if (i < 0) {
    return;
  }
  messes.splice(i, 1);
  scene.remove(m.o);
  if (q) {
    return;
  }
  emitParticles('star', m.o.position.clone().add(vec3(0, 0.15, 0)), 4);
  sound.pop();
  if (m.k === 'poo') {
    earnCoins(REWARDS.scoopLitter.coins, 'scoop');
    say('All scooped up. Good neighbor!');
  } else {
    earnCoins(REWARDS.mopUp.coins, 'mop');
    say('Mopped up. No harm done.');
  }
}

export function tapMess() {
  for (const m of messes) {
    if (m.o.visible) {
      const s = new THREE.Sphere(m.o.position.clone().add(vec3(0, 0.05, 0)), 0.2);
      if (raycaster.ray.intersectsSphere(s)) {
        mopUp(m);
        return true;
      }
    }
  }
  return false;
}

export const recordPottyBreak = (p) => {
  const n = (p.data.pkn = (p.data.pkn || 0) + 1);
  return n % 3 === 0 ? 'poo' : 'pee';
};

export const pointBehind = (pet, f = 0.42) => [
  pet.pos.x - Math.sin(pet.yaw) * f * pet.root.scale.x,
  pet.pos.z - Math.cos(pet.yaw) * f * pet.root.scale.x,
];

export const litShow = () => {
  for (const it of roomState.items) {
    if (it.k === 'litter') {
      it.o.userData.lump.forEach((o, i) => (o.visible = i < (savedGame.lit || 0)));
    }
  }
};

export function scoopLitter() {
  const n = savedGame.lit || 0;
  if (!n) {
    return say('The litter box is already clean.');
  }
  savedGame.lit = 0;
  litShow();
  earnCoins(n + 1, 'scoop');
  sound.pop();
  say('Scooped! Fresh litter box.');
  for (const p of ownPets()) {
    if (p.model.cat) {
      changeNeed(p, 'joy', 4);
    }
  }
  saveGame();
}

export function pottyBreak() {
  const pet = session.selectedPet;
  if (!pet) {
    return;
  }
  if (session.menu === 'potty') {
    setMenu('pet');
  }
  if (pet.data.potty > 78) {
    return say(pet.data.name + ' doesn’t need to go right now.');
  }
  if (pet.model.cat) {
    if (!savedGame.homes.living.it.some((a) => a[0] === 'litter')) {
      litterIn();
    }
    const h = Object.keys(savedGame.homes).find((k) => savedGame.homes[k].it.some((a) => a[0] === 'litter'));
    if (currentPlaceKey() !== h) {
      visitPlace(h);
    }
    setTimeout(
      () => {
        const l = roomState.items.find((i) => i.k === 'litter');
        if (l) {
          useItem(session.selectedPet, l);
        }
      },
      currentPlaceKey() === h ? 60 : 300,
    );
    return;
  }
  const go = () => {
    for (const s of [...scripts]) {
      if (s.stage) {
        finishScript(s);
      }
    }
    stopPetScript(session.selectedPet);
    playSolo(session.selectedPet, 'potty');
  };
  if (session.place !== 'yard') {
    visitPlace('yard');
    setTimeout(go, 500);
  } else {
    go();
  }
}
/* every home gets one litter box, tucked where there is room */

export /* every home gets one litter box, tucked where there is room */
function litterIn() {
  const L = savedGame.homes.living;
  if (!L || L.it.some((a) => a[0] === 'litter')) {
    return;
  }
  const s = ROOM_SIZES[L.sz] || ROOM_SIZES[0];
  L.it.push(['litter', -s[1] + 0.95, 1.55, HALF_PI, 0]);
  if (session.roomKey === 'living' && session.place !== 'yard' && session.builtRoomKey === 'living') {
    buildRoom();
    settle();
    buildNavGrid();
    savedGame.lz = 1;
  } else {
    session.builtRoomKey = null;
  }
}

/** A dot on the Potty button when somebody will need to go soon. */
function flagWhoNeedsToGo() {
  const isDue = ownPets().some((pet) => pet.data.potty < POTTY_SOON);
  document.querySelector('#dock [data-m="potty"]')?.classList.toggle('due', isDue);
}

const POTTY_SOON = 40;

export function pottyStep(dt) {
  flagWhoNeedsToGo();
  const y = session.place === 'yard';
  for (const pet of pets) {
    if (pet.isVisitor) {
      continue;
    }
    const st = stageOf(pet.data);
    pet.data.potty = Math.max(
      0,
      (pet.data.potty ?? 85) -
        (dt / 60) * 2.1 * needDrain(pet, 'potty') * (st === 0 ? 1.8 : st === 3 ? 1.35 : 1),
    );
    if (pet.loc !== currentPlaceKey()) {
      if (pet.data.potty < 40 && (pet.loc === 'yard' || pet.model.cat)) {
        pet.data.potty = 100;
      } else if (pet.data.potty < 20) {
        pet.data.potty = 45;
      }
      continue;
    }
    if (
      pet.data.potty <= (pet.data.house > 4 ? 1 : 7) &&
      isPetFree(pet) &&
      session.mode === 'play' &&
      !session.openGame
    ) {
      stopPetScript(pet);
      playSolo(pet, y ? 'potty' : 'accident');
    }
  }
  for (const m of [...messes]) {
    m.o.visible = m.loc === currentPlaceKey() && session.mode === 'play';
    m.t -= dt;
    if (m.t < 0) {
      mopUp(m, true);
    }
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
const moreSoloHabits = {
  potty: takePottyBreak,
  *askout(pet) {
    const d = doorAt();
    setStatus(pet, 'needs to go out');
    walkTo(pet, d[0] - 0.3, d[1], true);
    yield untilStill(pet);
    for (let i = 0; i < 4; i++) {
      holdPose(pet, 'sit', Math.PI / 2, null);
      yield seconds(0.8);
      pet.look = camera3d.position;
      pet.open(0.3);
      sound.tone(620, 480, 0.28, 'sine', 0.07);
      if (pet.loc === currentPlaceKey() && i === 0) {
        say(pet.data.name + ' is by the door and needs to go out. Tap Potty, then Potty break.');
      }
      holdPose(pet, 'five', Math.PI / 2);
      yield seconds(0.8);
      pet.wiggleTimer = 0.7;
      holdPose(pet, 'stand', Math.PI / 2);
      yield seconds(0.9);
    }
  },
  *accident(p) {
    setStatus(p, 'uh-oh');
    holdPose(p, 'squat', clearYaw(p, p.yaw), null);
    yield seconds(2.2);
    leaveMess('pee', ...pointBehind(p));
    p.data.potty = 80;
    p.fear = 0.8;
    holdPose(p, 'crouch', angleToCamera(p), camera3d.position);
    if (isPetHere(p)) {
      say(p.data.name + ' couldn’t wait. It happens! Tap it to clean up.');
    }
    yield seconds(2.4);
  },
};

const moreFurniture = {
  litter: {
    n: 'Litter box',
    p: 15,
    w: 1.25,
    d: 1,
    use: 'litter',
    h: 0.09,
    sp: [[0, 0]],
    like: [0, 0],
    cols: ['#8fb7c9', '#ef9f86', '#b9a3d6'],
    mk(c) {
      const m = matte(c);
      const g = group(
        roundedBox(0.86, 0.05, 0.7, 0.02, m, 0, 0.03, 0),
        roundedBox(0.8, 0.04, 0.64, 0.01, matte('#d9cdb8'), 0, 0.085, 0),
      );
      for (const s of [-1, 1]) {
        g.add(roundedBox(0.06, 0.24, 0.72, 0.025, m, s * 0.42, 0.12, 0));
      }
      g.add(
        roundedBox(0.88, 0.24, 0.06, 0.025, m, 0, 0.12, -0.34),
        roundedBox(0.88, 0.13, 0.06, 0.025, m, 0, 0.07, 0.34),
      );
      const l = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const o = sphere(0.045, matte('#6b4428'), -0.2 + i * 0.2, 0.11, 0.1 - (i % 2) * 0.2, 1.3, 0.7, 1, 10);
        o.visible = false;
        l.add(o);
      }
      g.add(l);
      g.userData.lump = l.children;
      for (const o of g.children) {
        o.position.x *= 1.32;
        o.position.z *= 1.26;
        if (o !== l) {
          o.scale.set(o.scale.x * 1.32, 1, o.scale.z * 1.26);
        }
      }
      return g;
    },
  },
};

export function setup() {
  Object.assign(SOLO_HABITS, moreSoloHabits);
  Object.assign(FURNITURE, moreFurniture);
  FURNITURE_USES.litter = function* (pet, it) {
    if (!pet.model.cat) {
      const a = approach(it);
      walkTo(pet, a[0], a[1], false, 'sniff');
      yield untilStill(pet);
      holdPose(pet, 'sniff', angleTo(pet, it.o.position));
      yield seconds(1.6);
      pet.headTiltTimer = 1;
      pet.headTiltAngle = 0.3;
      yield seconds(1);
      return;
    }
    yield* climbOn(pet, it, 0, -0.02, 0.09);
    setStatus(pet, 'in the litter box');
    const yw = it.o.rotation.y;
    holdPose(pet, 'dig', yw, null);
    for (let i = 0; i < 4; i++) {
      emitParticles('dirt', vec3(pet.pos.x, 0.15, pet.pos.z + 0.2), 1, {
        z: 0.05,
        g: 4,
        vy: 0.8,
      });
      sound.tone(randomBetween(900, 700), 500, 0.05, 'square', 0.02);
      yield seconds(0.3);
    }
    holdPose(pet, 'squat', yw, null);
    yield seconds(2.4);
    pet.data.potty = 100;
    savedGame.lit = Math.min(3, (savedGame.lit || 0) + 1);
    litShow();
    pet.wantYaw = yw + 2.8;
    yield seconds(0.7);
    holdPose(pet, 'dig');
    for (let i = 0; i < 5; i++) {
      emitParticles('dirt', vec3(pet.pos.x, 0.15, pet.pos.z), 1, {
        z: 0.05,
        g: 4,
        vy: 0.8,
      });
      yield seconds(0.26);
    }
    if (savedGame.lit > 2) {
      changeNeed(pet, 'joy', -3);
      if (pet === session.selectedPet) {
        say('The litter box is full. Tap it to scoop.');
      }
    }
    yield* climbOff(pet);
    pet.shake2 = 0.4;
    yield seconds(0.6);
    if (chance(0.35)) {
      const b = walkableBounds();
      pet.lab = 'having the zoomies';
      walkTo(pet, randomBetween(b.x1, b.x0), randomBetween(b.z1, b.z0), true);
      yield untilStill(pet);
    }
  };
}
