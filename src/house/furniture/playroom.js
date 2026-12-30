/** Trampoline, seesaw, pop-up mice, dance floor. */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { clamp, ease, lerp, pick, randomBetween } from '../../core/helpers.js';
import { HALF_PI, chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { enjoy, leave, pointOn, tell, walkToFront } from './furniture-kit.js';
import { climbOn, setStatus } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

const BOUNCES = 9;
const SPIN_ON_BOUNCE = 5;
const MAT_HEIGHT = { resting: 0.33, pressed: 0.24 };
const MOUSE_ROUNDS = 7;
const MOUSE_HEIGHT = { up: 0.36, hiding: 0.12 };
const HOP_EVERY = 3;
const NOTE_EVERY = 4;
const SPIN_ON_BEATS = [7, 14];

const BOUNCE_HEIGHT = 0.36;

const trampoline = {
  key: 'trampoline',
  name: 'Mini trampoline',
  price: 70,
  rooms: ['play'],
  width: 1.6,
  depth: 1.6,
  likedBy: { dog: 8, cat: 4 },
  colors: ['#5f9fb8', '#e8725a', '#7fae6a'],
  button: 'Bounce!',
  build(color) {
    const rim = torus(0.72, 0.07, fabric(color), 0, 0.33, 0);
    rim.rotation.x = HALF_PI;
    const mat = cylinder(0.66, 0.66, 0.02, matte('#3d3a45'), 0, 0.33, 0, 32);
    const model = group(rim, mat);
    for (let i = 0; i < 6; i++) {
      const turn = (i / 6) * Math.PI * 2;
      model.add(
        cylinder(0.03, 0.03, 0.32, matte('#cfd6dc'), Math.cos(turn) * 0.68, 0.16, Math.sin(turn) * 0.68, 8),
      );
    }
    model.userData.mat = mat;
    return model;
  },
  *use(pet, item) {
    const { mat } = item.o.userData;
    yield* climbOn(pet, item, 0, 0, BOUNCE_HEIGHT);
    setStatus(pet, 'bouncing');
    try {
      for (let bounce = 0; bounce < BOUNCES; bounce++) {
        const height = lerp(0.25, 0.75, Math.min(1, bounce / 4));
        mat.position.y = MAT_HEIGHT.pressed;
        sound.tone(190 + bounce * 18, 330 + bounce * 18, 0.12, 'triangle', 0.13);
        holdPose(pet, bounce % 3 === 2 ? 'stretch' : 'stand', angleToCamera(pet) + randomBetween(0.6, -0.6));
        pet.hop(height);
        if (bounce === SPIN_ON_BOUNCE) pet.spinT = 1;
        yield seconds(0.12);
        mat.position.y = MAT_HEIGHT.resting;
        yield () => pet.jumpTime >= 1;
      }
    } finally {
      mat.position.y = MAT_HEIGHT.resting;
    }
    tell(pet, `Nine bounces! ${pet.data.name} touched the sky, more or less.`);
    yield* enjoy(pet, 14, 'star');
    yield* leave(pet);
  },
};

const SEESAW = {
  halfLength: 0.95,
  pivotHeight: 0.24,
  maxTilt: 0.2,
  runUp: 0.45,
  walkSpeed: 0.55,
  wobblyPart: 0.2,
  plankThickness: 0.06,
  tipsAt: 0.12,
};

const seesaw = {
  key: 'seesaw',
  name: 'Seesaw',
  price: 55,
  rooms: ['play'],
  width: 2.3,
  depth: 0.75,
  likedBy: { dog: 7, cat: 4 },
  colors: ['#e8725a', '#f2b84b', '#8fc7f0'],
  button: 'Walk across',
  build(color) {
    const plank = group(
      roundedBox(2.2, 0.06, 0.5, 0.025, wood('#e0b27a'), 0, 0, 0),
      roundedBox(0.3, 0.065, 0.51, 0.025, matte(color), -0.92, 0, 0),
      roundedBox(0.3, 0.065, 0.51, 0.025, matte(color), 0.92, 0, 0),
    );
    plank.position.y = SEESAW.pivotHeight;
    plank.rotation.z = SEESAW.maxTilt;
    const roller = cylinder(0.12, 0.12, 0.6, matte(color), 0, 0.12, 0, 20);
    roller.rotation.x = HALF_PI;
    const model = group(plank, roller);
    model.userData.plank = plank;
    return model;
  },
  *use(pet, item) {
    const { plank } = item.o.userData;
    const [startX, startZ] = localPoint(item.o, -SEESAW.halfLength - SEESAW.runUp, 0);
    walkTo(pet, startX, startZ);
    yield untilStill(pet);
    setStatus(pet, 'on the seesaw');
    const heading = item.o.rotation.y + HALF_PI;
    holdPose(pet, 'sniff', heading);
    yield seconds(0.7);
    pet.free = true;
    let hasTipped = false;
    try {
      for (
        let along = -SEESAW.halfLength;
        along < SEESAW.halfLength;
        along += clock.frameSeconds * SEESAW.walkSpeed
      ) {
        const [x, z] = localPoint(item.o, along, 0);
        const tilt = clamp(-along * 0.9, -SEESAW.maxTilt, SEESAW.maxTilt);
        plank.rotation.z = lerp(plank.rotation.z, tilt, ease(6, clock.frameSeconds));
        pet.activity = 'do';
        pet.pose = Math.abs(along) < SEESAW.wobblyPart ? 'crouch' : 'stand';
        pet.wantYaw = heading;
        pet.v = SEESAW.walkSpeed;
        const surface = SEESAW.pivotHeight + Math.sin(plank.rotation.z) * along + SEESAW.plankThickness / 2;
        const stepUp = clamp((along + SEESAW.halfLength) * 5, 0, 1);
        pet.pos.set(lerp(pet.pos.x, x, 0.3), surface * stepUp, lerp(pet.pos.z, z, 0.3));
        if (!hasTipped && along > SEESAW.tipsAt) {
          hasTipped = true;
          sound.tone(150, 90, 0.16, 'triangle', 0.18);
          pet.tw = 0.3;
        }
        yield seconds(0);
      }
      const [endX, endZ] = localPoint(item.o, SEESAW.halfLength + SEESAW.runUp, 0);
      pet.leap(endX, 0, endZ);
      yield () => !pet.leapArc;
    } finally {
      pet.free = false;
      pet.v = 0;
      if (!pet.leapArc) pet.pos.y = 0;
      plank.rotation.z = -SEESAW.maxTilt;
    }
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `It moved! ${pet.data.name} crossed anyway. Very brave.`);
    yield* enjoy(pet, 12);
  },
};

const MOUSE_HOLES = [-0.42, 0, 0.42];

const popMice = {
  key: 'popmice',
  name: 'Pop-up mouse box',
  price: 50,
  rooms: ['play', 'cafe'],
  width: 1.4,
  depth: 0.7,
  likedBy: { dog: 5, cat: 9 },
  colors: ['#7fae6a', '#f2b84b', '#b7a3d0'],
  button: 'Bop the mice',
  build(color) {
    const model = group(roundedBox(1.32, 0.26, 0.6, 0.06, matte(color), 0, 0.14, 0));
    model.userData.mice = MOUSE_HOLES.map((x) => {
      model.add(cylinder(0.13, 0.13, 0.01, matte('#4a3a30'), x, 0.272, 0, 24));
      const fur = fabric('#c9c2ba');
      const mouse = group(
        sphere(0.09, fur, 0, 0, 0, 1, 1.15, 1, 14),
        sphere(0.045, matte('#f3a9bd'), -0.07, 0.09, 0, 1, 1, 0.4, 10),
        sphere(0.045, matte('#f3a9bd'), 0.07, 0.09, 0, 1, 1, 0.4, 10),
        sphere(0.012, matte('#2b2320'), -0.03, 0.03, 0.085),
        sphere(0.012, matte('#2b2320'), 0.03, 0.03, 0.085),
        sphere(0.014, matte('#e8725a'), 0, 0, 0.1),
      );
      mouse.position.set(x, 0.12, 0);
      model.add(mouse);
      return mouse;
    });
    return model;
  },
  *use(pet, item) {
    const { mice } = item.o.userData;
    yield* walkToFront(pet, item, 'waiting for a mouse', { gap: 0.34 });
    let bops = 0;
    try {
      for (let round = 0; round < MOUSE_ROUNDS; round++) {
        const mouse = pick(mice);
        holdPose(pet, pet.model.cat ? 'crouch' : 'bow', pet.yaw, pointOn(item, mouse.position.x, 0.35, 0));
        pet.wiggleTimer = 0.4;
        yield seconds(randomBetween(0.9, 0.4));
        mouse.position.y = MOUSE_HEIGHT.up;
        sound.tone(900, 1300, 0.07, 'square', 0.05);
        yield seconds(0.28);
        holdPose(pet, 'five', pet.yaw, pointOn(item, mouse.position.x, 0.35, 0));
        yield seconds(0.16);
        if (chance(pet.model.cat ? 0.8 : 0.55)) {
          bops++;
          sound.pop();
          emitParticles('star', pointOn(item, mouse.position.x, 0.45, 0), 3);
        }
        mouse.position.y = MOUSE_HEIGHT.hiding;
        yield seconds(0.25);
      }
    } finally {
      mice.forEach((mouse) => (mouse.position.y = MOUSE_HEIGHT.hiding));
    }
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `${bops} out of ${MOUSE_ROUNDS} mice bopped. They’ll be back.`);
    yield* enjoy(pet, 6 + bops);
  },
};

const TILE_COLORS = ['#ff8fa3', '#ffd166', '#7bdff2', '#b2f7a1', '#cdb4ff'];
const DANCE_MOVES = ['stand', 'bow', 'sit', 'reach'];
const DANCE_TUNE = [523, 659, 784, 659, 587, 698, 880, 698];

const danceFloor = {
  key: 'dancefloor',
  name: 'Light-up dance floor',
  price: 85,
  rooms: ['play', 'cafe'],
  width: 1.7,
  depth: 1.4,
  likedBy: { dog: 8, cat: 4 },
  colors: ['#3d3a45', '#fff1dc', '#5b4536'],
  button: 'Dance',
  build(color) {
    const model = group(roundedBox(1.66, 0.05, 1.36, 0.02, matte(color), 0, 0.025, 0));
    const tiles = [];
    for (let column = 0; column < 4; column++) {
      for (let row = 0; row < 3; row++) {
        const material = new THREE.MeshBasicMaterial({ color: '#d8d2c8' });
        const tile = roundedBox(
          0.36,
          0.02,
          0.38,
          0.008,
          material,
          -0.6 + column * 0.4,
          0.055,
          -0.43 + row * 0.43,
        );
        tiles.push(tile);
        model.add(tile);
      }
    }
    model.userData.tiles = tiles;
    return model;
  },
  *use(pet, item) {
    const { tiles } = item.o.userData;
    yield* climbOn(pet, item, 0, 0, 0.06);
    setStatus(pet, 'dancing');
    try {
      for (let beat = 0; beat < DANCE_TUNE.length * 2; beat++) {
        const note = DANCE_TUNE[beat % DANCE_TUNE.length];
        sound.tone(note, note, 0.2, 'triangle', 0.12);
        tiles.forEach((tile) => tile.material.color.set(chance(0.5) ? pick(TILE_COLORS) : '#d8d2c8'));
        holdPose(pet, pick(DANCE_MOVES), angleToCamera(pet) + (beat % 2 ? 0.5 : -0.5));
        if (beat % HOP_EVERY === 0) pet.hop(0.16);
        if (SPIN_ON_BEATS.includes(beat)) pet.spinT = 1;
        if (beat % NOTE_EVERY === 0) emitParticles('note', pet.headPos(), 1);
        yield seconds(0.42);
      }
    } finally {
      tiles.forEach((tile) => tile.material.color.set('#d8d2c8'));
    }
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `${pet.data.name} has moves. Nobody taught them that.`);
    yield* enjoy(pet, 13, 'note');
    yield* leave(pet);
  },
};

export const PLAYROOM_FURNITURE = [trampoline, seesaw, popMice, danceFloor];
