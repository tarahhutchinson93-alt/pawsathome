/** Pastry case, café table for two, prize machine. */
import { sound } from '../../audio/sound-effects.js';
import { lerp, pick, randomBetween } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { roomGroup } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { changeNeed } from '../../game/session.js';
import { animateOver, enjoy, pointOn, tapWithPaw, tell, tiltHead, walkToFront } from './furniture-kit.js';
import { mouthAt, setStatus, toyMesh } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { glossy } from '../../wardrobe/party-items.js';

const glass = () => {
  const material = glossy('#e6f6fb', 0.08);
  material.transparent = true;
  material.opacity = 0.28;
  return material;
};

const PASTRIES = [
  'a bone-shaped éclair',
  'a salmon croissant',
  'a tiny pumpkin tart',
  'a cheese puff',
  'the biggest cupcake',
];

const pastryCase = {
  key: 'pastrycase',
  name: 'Pastry case',
  price: 75,
  rooms: ['cafe', 'kitchen'],
  width: 1.6,
  depth: 0.75,
  likedBy: { dog: 9, cat: 5 },
  colors: ['#f3a9bd', '#a9d6cf', '#fff1dc'],
  button: 'Choose a pastry',
  build(color) {
    const model = group(
      roundedBox(1.52, 0.4, 0.68, 0.04, matte(color), 0, 0.22, 0),
      roundedBox(1.54, 0.05, 0.7, 0.02, wood('#d9a56a'), 0, 1.07, 0),
      roundedBox(1.44, 0.03, 0.58, 0.01, matte('#fff6e6'), 0, 0.44, 0),
      roundedBox(1.44, 0.02, 0.4, 0.01, matte('#fff6e6'), 0, 0.74, -0.06),
    );
    const treats = ['#f3a9bd', '#c98d58', '#f6c544', '#e8725a', '#fff0c2', '#a56f43'];
    for (let i = 0; i < 12; i++) {
      const isTop = i > 5;
      const x = -0.58 + (i % 6) * 0.23;
      const y = isTop ? 0.79 : 0.5;
      const z = isTop ? -0.02 : 0.08;
      model.add(
        cylinder(0.055, 0.045, 0.06, matte('#e3b277'), x, y, z, 12),
        sphere(0.055, matte(treats[(i * 5) % 6]), x, y + 0.04, z, 1, 0.75, 1, 10),
      );
    }
    model.add(roundedBox(1.5, 0.6, 0.64, 0.02, glass(), 0, 0.75, 0));
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'choosing a pastry', { gap: 0.34 });
    for (const side of [-0.5, 0.45, 0]) {
      holdPose(pet, 'snoop', pet.yaw, pointOn(item, side, 0.6, 0.1));
      pet.wag = 0.8;
      yield seconds(0.9);
    }
    yield* tapWithPaw(pet, item);
    pet.open(0.3);
    sound.crunch();
    changeNeed(pet, 'food', 6);
    yield seconds(0.4);
    sound.crunch();
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `${pet.data.name} went for ${pick(PASTRIES)}. An excellent choice.`);
    yield* enjoy(pet, 11);
  },
};

const cafeTable = {
  key: 'cafetable',
  name: 'Café table for two',
  price: 55,
  rooms: ['cafe', 'kitchen', 'sun'],
  width: 1.05,
  depth: 1.05,
  likedBy: { dog: 7, cat: 6 },
  colors: ['#fff6e6', '#b5d3c0', '#f3a9bd'],
  button: 'Order a puppuccino',
  build(color) {
    const cups = [-0.17, 0.17].map((x) => {
      const cup = group(
        cylinder(0.07, 0.05, 0.1, matte('#8fb7c9'), 0, 0.05, 0, 16),
        sphere(0.062, matte('#fffdf6'), 0, 0.11, 0, 1, 0.7, 1, 12),
      );
      cup.position.set(x, 0.43, 0.12);
      return cup;
    });
    const model = group(
      cylinder(0.46, 0.46, 0.045, matte(color), 0, 0.4, 0, 34),
      cylinder(0.035, 0.035, 0.38, matte('#8a93a0'), 0, 0.2, 0, 12),
      cylinder(0.24, 0.26, 0.03, matte('#8a93a0'), 0, 0.015, 0, 24),
      cylinder(0.03, 0.035, 0.12, glossy('#e6f6fb', 0.1), 0, 0.48, -0.14, 12),
      sphere(0.045, matte('#e8725a'), 0, 0.58, -0.14, 1, 0.8, 1, 10),
      ...cups,
    );
    model.userData.foam = cups.map((cup) => cup.children[1]);
    return model;
  },
  *use(pet, item) {
    const [foam] = item.o.userData.foam;
    yield* walkToFront(pet, item, 'waiting to be served', { side: -0.17, gap: 0.2 });
    holdPose(pet, 'sit', pet.yaw, pointOn(item, -0.17, 0.5, 0.12));
    yield seconds(1.2);
    sound.tone(1250, 1250, 0.3, 'sine', 0.1);
    setStatus(pet, 'enjoying a puppuccino');
    try {
      holdPose(pet, 'lick', pet.yaw, pointOn(item, -0.17, 0.5, 0.12));
      yield* animateOver(3.5, (progress) => foam.scale.set(1, lerp(0.7, 0.08, progress), 1));
      changeNeed(pet, 'food', 4);
      changeNeed(pet, 'water', 6);
      holdPose(pet, 'sit', angleToCamera(pet));
      emitParticles('star', pet.headPos(), 2);
      tell(pet, `${pet.data.name} has a cream mustache and is wearing it proudly.`);
      yield* enjoy(pet, 12);
    } finally {
      foam.scale.set(1, 0.7, 1);
    }
  },
};

const CLAW = { restHeight: 1.25, reachHeight: 0.72 };

const prizeMachine = {
  key: 'clawmachine',
  name: 'Toy claw machine',
  price: 100,
  rooms: ['cafe', 'play'],
  width: 1,
  depth: 0.9,
  likedBy: { dog: 6, cat: 8 },
  colors: ['#e8725a', '#58b0c4', '#b7a3d0'],
  button: 'Play the claw machine',
  build(color) {
    const shell = matte(color);
    const metal = glossy('#cfd6dc', 0.3);
    const claw = group(
      cylinder(0.012, 0.012, 0.5, metal, 0, 0.27, 0, 6),
      sphere(0.045, metal, 0, 0, 0, 1, 0.8, 1, 10),
    );
    for (let i = 0; i < 3; i++) {
      const turn = (i / 3) * Math.PI * 2;
      const finger = cylinder(
        0.01,
        0.006,
        0.13,
        metal,
        Math.cos(turn) * 0.045,
        -0.06,
        Math.sin(turn) * 0.045,
        6,
      );
      finger.rotation.set(Math.sin(turn) * 0.45, 0, -Math.cos(turn) * 0.45);
      claw.add(finger);
    }
    claw.position.y = CLAW.restHeight;
    const model = group(
      roundedBox(0.92, 0.52, 0.82, 0.05, shell, 0, 0.27, 0),
      roundedBox(0.94, 0.2, 0.84, 0.06, shell, 0, 1.66, 0),
      roundedBox(0.5, 0.06, 0.18, 0.02, matte('#fff6e6'), 0, 0.5, 0.46),
      sphere(0.04, matte('#f6c544'), -0.12, 0.56, 0.46, 1, 1, 1, 10),
      sphere(0.03, matte('#7fae6a'), 0.12, 0.54, 0.46, 1, 0.6, 1, 10),
      claw,
    );
    for (const x of [-0.42, 0.42])
      for (const z of [-0.37, 0.37]) model.add(cylinder(0.025, 0.025, 1.06, metal, x, 1.05, z, 8));
    const plush = ['#f3a9bd', '#f6c544', '#8fc7f0', '#b5d3c0', '#e59a7c'];
    for (let i = 0; i < 12; i++) {
      model.add(
        sphere(
          0.095,
          fabric(plush[i % 5]),
          -0.28 + (i % 4) * 0.19,
          0.6 + (i % 2) * 0.05,
          -0.24 + Math.floor(i / 4) * 0.22,
          1,
          0.9,
          1,
          10,
        ),
      );
    }
    const ring = torus(0.05, 0.012, matte('#fff6e6'), 0, 1.66, 0.43);
    model.add(ring, roundedBox(0.88, 1.02, 0.78, 0.02, glass(), 0, 1.05, 0));
    model.userData.claw = claw;
    return model;
  },
  *use(pet, item) {
    const { claw } = item.o.userData;
    yield* walkToFront(pet, item, 'playing the claw machine', { gap: 0.36 });
    try {
      yield* tapWithPaw(pet, item);
      const targetX = randomBetween(0.24, -0.24);
      holdPose(pet, 'reach', pet.yaw, pointOn(item, 0, 0.9, 0));
      yield* animateOver(1.1, (progress) => (claw.position.x = targetX * progress));
      yield* tapWithPaw(pet, item);
      const { restHeight, reachHeight } = CLAW;
      yield* animateOver(0.8, (progress) => (claw.position.y = lerp(restHeight, reachHeight, progress)));
      sound.tone(500, 500, 0.08, 'square', 0.06);
      yield* animateOver(0.8, (progress) => (claw.position.y = lerp(reachHeight, restHeight, progress)));
      if (chance(0.55)) {
        sound.yay();
        pet.toy = toyMesh('plush');
        roomGroup.add(pet.toy);
        holdPose(pet, 'sit', angleToCamera(pet));
        yield* animateOver(1.6, () => pet.toy.position.copy(mouthAt(pet)));
        tell(pet, `A prize! ${pet.data.name} won it fair and square.`);
        yield* enjoy(pet, 15, 'star');
      } else {
        holdPose(pet, 'sit', angleToCamera(pet));
        tiltHead(pet, 1, 0.35);
        tell(pet, `So close! The claw let go. ${pet.data.name} wants another turn.`);
        yield* enjoy(pet, 6);
      }
    } finally {
      claw.position.set(0, CLAW.restHeight, 0);
    }
  },
};

export const PET_CAFE_FURNITURE = [pastryCase, cafeTable, prizeMachine];
