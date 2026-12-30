/** Baking oven, fruit stand, ice cream cart, puppuccino bar and neon paw. */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { lerp, pick } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { changeNeed } from '../../game/session.js';
import { animateOver, enjoy, pointOn, tapWithPaw, tell, tiltHead, walkToFront } from './furniture-kit.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { coneModel } from '../../wardrobe/hats.js';
import { glossy } from '../../wardrobe/party-items.js';

/** A few quick mouthfuls. */
function* nibble(pet, bites, food) {
  for (let bite = 0; bite < bites; bite++) {
    pet.open(0.16);
    sound.crunch();
    yield seconds(0.34);
  }
  changeNeed(pet, 'food', food);
}

const OVEN_DOOR = { closed: 0, open: 1.35 };

const bakingOven = {
  key: 'oven',
  name: 'Biscuit oven',
  price: 80,
  rooms: ['kitchen'],
  width: 1.1,
  depth: 0.85,
  likedBy: { dog: 9, cat: 4 },
  colors: ['#8fc7c4', '#f3b9c6', '#fff1dc', '#e8725a'],
  button: 'Bake biscuits',
  build(color) {
    const body = glossy(color, 0.4);
    const steel = glossy('#cfd6dc', 0.3);
    const glow = new THREE.MeshBasicMaterial({ color: '#ffb45e' });
    const door = group(
      roundedBox(0.84, 0.5, 0.05, 0.03, body, 0, 0.25, 0),
      roundedBox(0.58, 0.24, 0.02, 0.02, glow, 0, 0.25, 0.022),
      roundedBox(0.6, 0.035, 0.05, 0.015, steel, 0, 0.45, 0.05),
    );
    door.position.set(0, 0.14, 0.39);
    const model = group(
      roundedBox(1.02, 0.9, 0.74, 0.05, body, 0, 0.47, 0),
      roundedBox(0.8, 0.44, 0.02, 0.01, matte('#5a3a28'), 0, 0.39, 0.37),
      roundedBox(1.06, 0.05, 0.78, 0.02, steel, 0, 0.93, 0),
      roundedBox(1.02, 0.3, 0.08, 0.03, body, 0, 1.08, -0.35),
      door,
    );
    for (const [x, z] of [
      [-0.25, -0.12],
      [0.25, -0.12],
      [-0.25, 0.18],
      [0.25, 0.18],
    ])
      model.add(cylinder(0.12, 0.12, 0.02, matte('#4a4550'), x, 0.96, z, 22));
    model.add(
      cylinder(0.13, 0.11, 0.16, glossy('#e8725a', 0.35), 0.25, 1.04, -0.12, 20),
      sphere(0.025, matte('#3f3a45'), 0.25, 1.15, -0.12),
    );
    for (let i = 0; i < 4; i++) {
      const knob = cylinder(0.03, 0.03, 0.03, matte('#fff6e6'), -0.3 + i * 0.2, 0.78, 0.385, 12);
      knob.rotation.x = HALF_PI;
      model.add(knob);
    }
    model.userData.door = door;
    return model;
  },
  *use(pet, item) {
    const { door } = item.o.userData;
    yield* walkToFront(pet, item, 'waiting for biscuits', { gap: 0.72 });
    holdPose(pet, 'sit', pet.yaw, pointOn(item, 0, 0.4, 0.4));
    for (let tick = 0; tick < 5; tick++) {
      sound.tone(1200, 1180, 0.03, 'square', 0.04);
      tiltHead(pet, 0.5, tick % 2 ? 0.3 : -0.3);
      yield seconds(0.55);
    }
    sound.tone(1760, 1760, 0.5, 'sine', 0.14);
    try {
      yield* animateOver(
        0.6,
        (progress) => (door.rotation.x = lerp(OVEN_DOOR.closed, OVEN_DOOR.open, progress)),
      );
      emitParticles('smoke', pointOn(item, 0, 0.6, 0.5), 6, { z: 0.2, vy: 0.5 });
      setStatus(pet, 'testing the biscuits');
      yield seconds(0.7);
      holdPose(pet, 'gnaw', angleToCamera(pet) + 0.5);
      yield* nibble(pet, 5, 8);
      tell(
        pet,
        pick([
          `${pet.data.name} says they need another test. And another.`,
          'Fresh from the oven, gone in five seconds.',
        ]),
      );
      yield* enjoy(pet, 12);
    } finally {
      door.rotation.x = OVEN_DOOR.closed;
    }
  },
};

const FRUIT = [
  ['#e8504a', 1, 1],
  ['#f39a3a', 1, 1],
  ['#f6d24a', 2, 0.8],
  ['#8fc25a', 1, 1.1],
];

const fruitStand = {
  key: 'fruit',
  name: 'Fruit stand',
  price: 35,
  rooms: ['kitchen', 'cafe', 'sun'],
  width: 1.3,
  depth: 0.75,
  likedBy: { dog: 6, cat: 3 },
  colors: ['#c98d58', '#fff1dc', '#7fae6a'],
  button: 'Pick a snack',
  build(color) {
    const timber = wood(color);
    const model = group();
    for (const [level, z] of [0.18, -0.12].entries()) {
      const y = 0.4 + level * 0.32;
      model.add(
        roundedBox(1.25, 0.05, 0.36, 0.02, timber, 0, y, z),
        roundedBox(1.25, 0.12, 0.04, 0.015, timber, 0, y + 0.06, z + 0.17),
      );
      for (let i = 0; i < 16; i++) {
        const [paint, stretch, height] = FRUIT[(Math.floor(i / 4) + level * 2) % FRUIT.length];
        model.add(
          sphere(
            0.062,
            matte(paint),
            -0.52 + (i % 8) * 0.148,
            y + 0.08 + Math.floor(i / 8) * 0.03,
            z - 0.05 + Math.floor(i / 8) * 0.1,
            stretch === 2 ? 0.75 : 1,
            height,
            stretch === 2 ? 1.5 : 1,
            12,
          ),
        );
      }
    }
    for (const x of [-0.58, 0.58])
      model.add(
        roundedBox(0.06, 1.7, 0.06, 0.02, timber, x, 0.85, -0.28),
        roundedBox(0.06, 0.42, 0.06, 0.02, timber, x, 0.21, 0.3),
      );
    for (let i = 0; i < 6; i++) {
      const stripe = roundedBox(
        0.225,
        0.03,
        0.66,
        0.01,
        matte(i % 2 ? '#fff6e6' : '#e8725a'),
        -0.56 + i * 0.225,
        1.68,
        0,
      );
      stripe.rotation.x = 0.28;
      model.add(stripe);
    }
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'shopping for fruit', { gap: 0.32 });
    for (const side of [-0.4, 0.4]) {
      holdPose(pet, 'reach', pet.yaw, pointOn(item, side, 0.5, 0.2));
      yield seconds(0.9);
    }
    yield* nibble(pet, 3, 5);
    changeNeed(pet, 'water', 4);
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(
      pet,
      pick([
        `${pet.data.name} chose a slice of apple. Very sensible.`,
        `Banana for ${pet.data.name}. A whole mouthful.`,
        `${pet.data.name} paid in tail wags.`,
      ]),
    );
    yield* enjoy(pet, 9);
  },
};

const iceCreamCart = {
  key: 'icecream',
  name: 'Ice cream cart',
  price: 70,
  rooms: ['cafe', 'kitchen', 'play'],
  width: 1.4,
  depth: 0.8,
  likedBy: { dog: 9, cat: 7 },
  colors: ['#f7b9c8', '#a9dcd8', '#fff1c4'],
  button: 'One scoop, please',
  build(color) {
    const paint = glossy(color, 0.4);
    const model = group(
      roundedBox(1.2, 0.56, 0.62, 0.06, paint, 0, 0.6, 0),
      roundedBox(1.26, 0.06, 0.68, 0.025, matte('#fffaf0'), 0, 0.9, 0),
      cylinder(0.022, 0.022, 0.95, matte('#fffaf0'), -0.52, 1.38, 0, 10),
      cylinder(0.022, 0.022, 0.95, matte('#fffaf0'), 0.52, 1.38, 0, 10),
    );
    for (let i = 0; i < 7; i++)
      model.add(roundedBox(0.2, 0.05, 0.86, 0.02, matte(i % 2 ? '#fffaf0' : color), -0.6 + i * 0.2, 1.86, 0));
    for (const [i, scoop] of ['#f7a8bb', '#fff6e0', '#b8dcae', '#f3cf8a'].entries())
      model.add(sphere(0.1, matte(scoop), -0.4 + i * 0.27, 0.94, 0.06, 1, 0.75, 1, 14));
    for (const x of [-0.42, 0.42]) {
      const wheel = torus(0.2, 0.03, matte('#c98d58'), x, 0.23, 0.33);
      model.add(wheel);
      for (let spoke = 0; spoke < 3; spoke++) {
        const bar = roundedBox(0.38, 0.02, 0.02, 0.005, matte('#c98d58'), x, 0.23, 0.33);
        bar.rotation.z = (spoke * Math.PI) / 3;
        model.add(bar);
      }
    }
    const cone = group(
      coneModel(0.13, 0.34, fabric('#e0a95a'), 0, 0, 0, 16),
      sphere(0.15, matte('#f7a8bb'), 0, 0.2, 0, 1, 0.95, 1, 18),
    );
    cone.children[0].rotation.x = Math.PI;
    cone.position.set(0, 2.08, 0);
    model.add(cone);
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'choosing a flavor', { gap: 0.36 });
    holdPose(pet, 'reach', pet.yaw, pointOn(item, 0.1, 0.9, 0.1));
    for (const note of [784, 659, 784, 988]) {
      sound.tone(note, note, 0.18, 'triangle', 0.08);
      yield seconds(0.24);
    }
    yield seconds(0.5);
    setStatus(pet, 'enjoying a scoop');
    holdPose(pet, 'lick', angleToCamera(pet));
    for (let lick = 0; lick < 6; lick++) {
      pet.open(0.12);
      sound.tone(620, 760, 0.05, 'sine', 0.05);
      yield seconds(0.45);
    }
    changeNeed(pet, 'food', 6);
    changeNeed(pet, 'water', 4);
    pet.shake = 0.6;
    tell(
      pet,
      pick([
        `Strawberry nose! ${pet.data.name} regrets nothing.`,
        `Brain freeze. ${pet.data.name} would do it all again.`,
      ]),
    );
    yield* enjoy(pet, 13);
  },
};

const puppuccinoBar = {
  key: 'espresso',
  name: 'Puppuccino bar',
  price: 85,
  rooms: ['cafe', 'kitchen'],
  width: 1.6,
  depth: 0.75,
  likedBy: { dog: 8, cat: 7 },
  colors: ['#5f9ea0', '#e8735f', '#a56f43'],
  button: 'Order a puppuccino',
  build(color) {
    const steel = glossy('#cfd6dc', 0.25);
    const model = group(
      roundedBox(1.55, 0.7, 0.62, 0.05, matte(color), 0, 0.36, 0),
      roundedBox(1.64, 0.07, 0.72, 0.025, wood('#c98d58'), 0, 0.74, 0),
      roundedBox(0.56, 0.38, 0.38, 0.05, steel, -0.4, 0.97, -0.04),
      roundedBox(0.6, 0.08, 0.42, 0.03, glossy('#e8735f', 0.4), -0.4, 1.19, -0.04),
      cylinder(0.03, 0.03, 0.08, matte('#3f3a45'), -0.4, 0.92, 0.18, 10),
      cylinder(0.055, 0.04, 0.08, glossy('#fffaf2', 0.3), -0.4, 0.82, 0.18, 16),
    );
    for (let i = 0; i < 4; i++)
      model.add(roundedBox(0.3, 0.5, 0.03, 0.02, matte('#fff6e6'), -0.55 + i * 0.365, 0.36, 0.31));
    for (let i = 0; i < 6; i++)
      model.add(
        cylinder(
          0.055,
          0.042,
          0.08,
          matte(['#f7a8bb', '#fff6e6', '#8ec9cf'][i % 3]),
          0.22 + (i % 3) * 0.16,
          0.82 + Math.floor(i / 3) * 0.075,
          0,
          14,
        ),
      );
    model.userData.spout = [-0.4, 0.86, 0.2];
    return model;
  },
  *use(pet, item) {
    const spout = () => pointOn(item, ...item.o.userData.spout);
    yield* walkToFront(pet, item, 'at the puppuccino bar', { side: -0.4, gap: 0.3 });
    holdPose(pet, 'reach', pet.yaw, spout());
    yield* tapWithPaw(pet, item);
    for (let puff = 0; puff < 4; puff++) {
      emitParticles('smoke', spout(), 2, { z: 0.15, vy: 0.6 });
      sound.tone(2200, 1600, 0.22, 'sawtooth', 0.02);
      yield seconds(0.4);
    }
    sound.tone(1760, 1760, 0.4, 'sine', 0.12);
    holdPose(pet, 'reach', pet.yaw, spout());
    for (let lap = 0; lap < 6; lap++) {
      pet.open(0.12);
      yield seconds(0.3);
    }
    changeNeed(pet, 'water', 12);
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `${pet.data.name} has a foam mustache and has not been told.`);
    yield* enjoy(pet, 12);
  },
};

const NEON = { base: 0.72, flicker: 0.28 };

const neonPaw = {
  key: 'neon',
  name: 'Neon paw sign',
  price: 50,
  rooms: ['cafe', 'play', 'living'],
  width: 1.1,
  depth: 0.45,
  likedBy: { dog: 4, cat: 6 },
  colors: ['#ff8fb0', '#7fe3e0', '#ffd36b', '#b79bff'],
  button: 'Boop the switch',
  build(color) {
    const tube = new THREE.MeshBasicMaterial({ color });
    const model = group(
      roundedBox(0.9, 0.05, 0.36, 0.02, wood('#5b4536'), 0, 0.025, 0),
      roundedBox(0.05, 0.9, 0.05, 0.02, wood('#5b4536'), 0, 0.48, -0.06),
      cylinder(0.5, 0.5, 0.035, matte('#3b3542'), 0, 1.15, -0.03, 40),
    );
    model.children[2].rotation.x = HALF_PI;
    const pad = torus(0.17, 0.02, tube, 0, 1.05, 0.02);
    pad.scale.y = 0.8;
    model.add(pad, torus(0.45, 0.018, tube, 0, 1.15, 0.01));
    for (const [x, y] of [
      [-0.24, 1.23],
      [-0.09, 1.36],
      [0.09, 1.36],
      [0.24, 1.23],
    ])
      model.add(torus(0.062, 0.017, tube, x, y, 0.02));
    Object.assign(model.userData, { tube, color: new THREE.Color(color), isOff: false });
    return model;
  },
  *use(pet, item) {
    const parts = item.o.userData;
    yield* walkToFront(pet, item, 'investigating the glow', { gap: 0.36 });
    try {
      for (let press = 0; press < 4; press++) {
        yield* tapWithPaw(pet, item);
        parts.isOff = !parts.isOff;
        sound.tone(parts.isOff ? 300 : 520, parts.isOff ? 200 : 700, 0.08, 'square', 0.05);
        tiltHead(pet, 0.6, press % 2 ? 0.35 : -0.35);
        yield seconds(0.7);
      }
      tell(pet, `On. Off. On. ${pet.data.name} has discovered power.`);
      yield* enjoy(pet, 9, 'star');
    } finally {
      parts.isOff = false;
    }
  },
  animate({ tube, color, isOff }, dt, now) {
    const glow = isOff ? 0.2 : NEON.base + NEON.flicker * (0.5 + 0.5 * Math.sin(now * 2));
    tube.color.copy(color).multiplyScalar(glow);
  },
};

export const KITCHEN_AND_CAFE_EXTRAS = [bakingOven, fruitStand, iceCreamCart, puppuccinoBar, neonPaw];
