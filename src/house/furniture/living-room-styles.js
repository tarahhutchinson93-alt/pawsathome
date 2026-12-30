/** Sofas, chairs, tables and lights in different styles for the living room. */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { pick } from '../../core/helpers.js';
import { HALF_PI, TAU, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { cylinder, extrude, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { changeNeed } from '../../game/session.js';
import { animateOver, enjoy, pointOn, tapWithPaw, tell, tiltHead, walkToFront } from './furniture-kit.js';
import { addButtons, brass, cushion, roll, shade, standOnLegs } from './shapes-for-furniture.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { glossy } from '../../wardrobe/party-items.js';

const MUG_PUSHES = 3;
const CRUMBS = 4;
const SOFA = { width: 2.9, depth: 1.2, height: 0.62 };
const SOFA_SEATS = [
  [-0.6, 0.12],
  [0.6, 0.12],
];

const sofa = (details) => ({
  ...SOFA,
  rooms: ['living', 'den'],
  seats: SOFA_SEATS,
  likedBy: { dog: 8, cat: 7 },
  isForResting: true,
  button: 'Lounge',
  ...details,
});

const shellSofa = sofa({
  key: 'shellsofa',
  name: 'Velvet shell sofa',
  price: 95,
  colors: ['#d98ba0', '#6f9f96', '#7f86c4', '#e0b25c'],
  build(color) {
    const velvet = fabric(color);
    const model = group(
      roundedBox(2.7, 0.26, 1.05, 0.13, velvet, 0, 0.36, 0.02),
      roundedBox(2.45, 0.18, 0.92, 0.09, fabric(shade(color, 0.16)), 0, 0.54, 0.08),
      roll(0.13, 2.4, brass(), 0, 0.2, 0),
    );
    for (let i = 0; i < 9; i++) {
      const along = i / 4 - 1;
      const petal = roundedBox(0.37, 1.02 - Math.abs(along) * 0.34, 0.24, 0.12, velvet);
      petal.position.set(along * 1.24, 0.86 - Math.abs(along) * 0.16, -0.42 + along * along * 0.34);
      petal.rotation.y = -along * 0.75;
      model.add(petal);
    }
    model.add(cushion(0.4, shade(color, 0.6), -0.86, 0.8, -0.1, 0.4));
    return standOnLegs(model, 1.1, 0.36, 0.24, brass(), { radius: 0.035, splay: 0.12 });
  },
});

const leatherSofa = sofa({
  key: 'chesterfield',
  name: 'Leather sofa',
  price: 100,
  colors: ['#8a4f32', '#3f5a4c', '#5a3a36', '#c39a6b'],
  build(color) {
    const leather = glossy(color, 0.48);
    const dark = matte(shade(color, 0.35, '#000000'));
    const model = group(
      roundedBox(2.7, 0.36, 1.05, 0.07, leather, 0, 0.3, 0),
      roundedBox(2.35, 0.55, 0.24, 0.1, leather, 0, 0.72, -0.4),
      roll(0.16, 2.75, leather, 0, 0.96, -0.42),
    );
    for (const x of [-0.6, 0.6])
      model.add(
        roundedBox(1.14, 0.2, 0.84, 0.08, glossy(shade(color, 0.08), 0.5), x, 0.55, 0.1),
        roll(0.16, 1.05, leather, x * 2.13, 0.74, 0.02, true),
        roundedBox(0.2, 0.46, 1, 0.05, leather, x * 2.13, 0.5, 0.02),
        cylinder(0.075, 0.075, 0.02, dark, x * 2.13, 0.74, 0.56, 18),
      );
    model.children.at(-1).rotation.x = model.children.at(-5).rotation.x = HALF_PI;
    addButtons(model, dark, { width: 2.1, bottom: 0.68, top: 0.9, z: -0.275, columns: 8, rows: 2 });
    return standOnLegs(model, 1.2, 0.4, 0.13, wood('#5b3a26'), { radius: 0.05 });
  },
});

const retroSofa = sofa({
  key: 'retrosofa',
  name: 'Retro sofa',
  price: 80,
  colors: ['#e0913f', '#5f9a94', '#b9c06a', '#c9634f'],
  build(color) {
    const cover = fabric(color);
    const frame = wood('#a4683a');
    const model = group(
      roundedBox(2.75, 0.08, 1, 0.03, frame, 0, 0.36, 0),
      roundedBox(2.75, 0.07, 0.07, 0.03, frame, 0, 1.12, -0.5),
    );
    for (const x of [-0.86, 0, 0.86]) {
      const back = roundedBox(0.83, 0.62, 0.18, 0.07, cover, x, 0.86, -0.38);
      back.rotation.x = -0.16;
      model.add(roundedBox(0.84, 0.18, 0.88, 0.07, cover, x, 0.5, 0.06), back);
      model.add(sphere(0.03, matte(shade(color, 0.3, '#000000')), x, 0.86, -0.27, 1, 1, 0.5, 8));
    }
    for (const x of [-1.36, 1.36])
      model.add(
        roundedBox(0.09, 0.05, 1, 0.02, frame, x, 0.82, 0),
        roundedBox(0.06, 0.46, 0.06, 0.02, frame, x, 0.6, 0.42),
        roundedBox(0.06, 0.8, 0.06, 0.02, frame, x, 0.76, -0.46),
      );
    model.add(cushion(0.38, '#fff1dc', 0.98, 0.78, -0.14, -0.3));
    return standOnLegs(model, 1.18, 0.36, 0.36, frame, { splay: 0.2 });
  },
});

const PLAID = { squares: 4, size: 0.02 };

const farmhouseSofa = sofa({
  key: 'farmsofa',
  name: 'Farmhouse loveseat',
  price: 75,
  width: 2.3,
  seats: [
    [-0.42, 0.12],
    [0.42, 0.12],
  ],
  colors: ['#b9524a', '#5f7fa8', '#7f9a5f', '#c9a06a'],
  build(color) {
    const cream = fabric('#f7ecd8');
    const stripe = fabric(color);
    const model = group(
      roundedBox(2.15, 0.52, 1.05, 0.06, cream, 0, 0.27, 0),
      roundedBox(2.15, 0.86, 0.26, 0.13, cream, 0, 0.8, -0.42),
      roundedBox(1.66, 0.18, 0.86, 0.08, cream, 0, 0.55, 0.08),
    );
    for (const x of [-0.97, 0.97]) model.add(roundedBox(0.28, 0.72, 1.05, 0.13, cream, x, 0.42, 0.02));
    for (let i = 0; i <= PLAID.squares; i++) {
      const along = (i / PLAID.squares - 0.5) * 1.5;
      model.add(
        roundedBox(0.07, PLAID.size, 0.84, 0.008, stripe, along, 0.636, 0.08),
        roundedBox(0.07, 0.5, PLAID.size, 0.008, stripe, along, 0.94, -0.284),
      );
    }
    for (const z of [-0.18, 0.08, 0.34])
      model.add(roundedBox(1.62, PLAID.size, 0.05, 0.008, stripe, 0, 0.638, z));
    const throwBlanket = roundedBox(0.5, 0.05, 0.62, 0.02, stripe, 0.97, 0.8, 0.1);
    model.add(throwBlanket, roundedBox(0.04, 0.42, 0.62, 0.02, stripe, 1.13, 0.6, 0.1));
    model.add(cushion(0.42, color, -0.55, 0.84, -0.14, 0.3));
    return model;
  },
});

const cloudSofa = sofa({
  key: 'cloudsofa',
  name: 'Cloud sofa',
  price: 110,
  height: 0.5,
  colors: ['#f4efe6', '#c9d6e4', '#e9cfd6', '#b9c9b4'],
  build(color) {
    const puff = fabric(color);
    const model = group(roundedBox(2.7, 0.24, 1.1, 0.12, puff, 0, 0.17, 0));
    for (const x of [-0.88, 0, 0.88])
      model.add(
        roundedBox(0.92, 0.32, 1, 0.15, puff, x, 0.36, 0.08),
        sphere(0.42, puff, x, 0.76, -0.36, 1.08, 0.82, 0.55, 22),
      );
    for (const x of [-1.32, 1.32])
      model.add(
        sphere(0.3, puff, x, 0.52, -0.16, 0.62, 0.95, 1.1, 20),
        sphere(0.27, puff, x, 0.46, 0.28, 0.62, 0.9, 1, 20),
      );
    model.add(cushion(0.4, shade(color, 0.3, '#c98d58'), -0.95, 0.72, -0.06, 0.5));
    return model;
  },
});

const wingChair = sofa({
  key: 'wingchair',
  name: 'Wingback chair',
  price: 50,
  width: 1.25,
  depth: 1.15,
  height: 0.6,
  seats: [[0, 0.12]],
  likedBy: { dog: 4, cat: 8 },
  colors: ['#5f7f6b', '#b5604f', '#6a6fa3', '#d9b27a'],
  build(color) {
    const cover = fabric(color);
    const model = group(
      roundedBox(1.02, 0.28, 0.92, 0.1, cover, 0, 0.38, 0.02),
      roundedBox(0.84, 0.16, 0.8, 0.07, fabric(shade(color, 0.18)), 0, 0.54, 0.08),
      roundedBox(1, 1.15, 0.2, 0.1, cover, 0, 1.02, -0.4),
    );
    for (const x of [-0.52, 0.52]) {
      const wing = roundedBox(0.13, 0.62, 0.46, 0.06, cover, x, 1.22, -0.2);
      wing.rotation.y = x * -0.35;
      model.add(wing, roll(0.1, 0.86, cover, x, 0.78, 0.06, true));
      model.add(roundedBox(0.12, 0.36, 0.84, 0.05, cover, x, 0.6, 0.05));
    }
    addButtons(model, matte(shade(color, 0.3, '#000000')), {
      width: 0.6,
      bottom: 0.84,
      top: 1.38,
      z: -0.295,
      columns: 4,
      rows: 4,
    });
    return standOnLegs(model, 0.42, 0.36, 0.26, wood('#6b4327'), { splay: 0.1 });
  },
});

const beanBag = sofa({
  key: 'beanbag',
  name: 'Bean bag',
  price: 25,
  width: 1.15,
  depth: 1.15,
  height: 0.34,
  seats: [[0, 0.06]],
  rooms: ['living', 'play', 'bedroom'],
  likedBy: { dog: 7, cat: 8 },
  colors: ['#6fb3bd', '#ef9f86', '#b7a3d0', '#9cc08a'],
  button: 'Flop into it',
  build(color) {
    const cover = fabric(color);
    const panel = fabric(shade(color, 0.22));
    const model = group(
      sphere(0.56, cover, 0, 0.2, 0.04, 1, 0.5, 1, 28),
      sphere(0.44, cover, 0, 0.42, -0.24, 1.05, 0.72, 0.6, 26),
      sphere(0.05, panel, 0, 0.72, -0.26, 1, 0.7, 1, 12),
    );
    for (const x of [-0.3, 0.3]) model.add(sphere(0.38, panel, x, 0.23, 0.12, 0.35, 0.58, 1, 20));
    return model;
  },
});

const oakTable = {
  key: 'oaktable',
  name: 'Oak coffee table',
  price: 35,
  rooms: ['living', 'den'],
  width: 1.5,
  depth: 0.85,
  likedBy: { dog: 6, cat: 5 },
  colors: ['#b98352', '#7a5238', '#efe2cc'],
  button: ['Check for crumbs', 'Rearrange the table'],
  build(color) {
    const oak = wood(color);
    const mug = group(
      cylinder(0.055, 0.05, 0.11, matte('#5f9fb8'), 0, 0.055, 0, 18),
      torus(0.036, 0.011, matte('#5f9fb8'), 0.066, 0.058, 0),
      cylinder(0.046, 0.046, 0.01, matte('#6b4226'), 0, 0.106, 0, 16),
    );
    mug.position.set(0.42, 0.485, 0.18);
    const model = group(
      roundedBox(1.45, 0.08, 0.8, 0.035, oak, 0, 0.44, 0),
      roundedBox(1.2, 0.04, 0.6, 0.015, oak, 0, 0.17, 0),
      roundedBox(0.44, 0.05, 0.3, 0.01, matte('#e8725a'), -0.36, 0.505, -0.06),
      roundedBox(0.4, 0.045, 0.27, 0.01, matte('#f6d48a'), -0.34, 0.55, -0.05),
      cylinder(0.12, 0.07, 0.05, matte('#fffaf0'), 0.05, 0.505, -0.12, 22),
      mug,
    );
    for (const x of [0, 0.07, -0.05])
      model.add(sphere(0.045, matte('#d99a4e'), 0.05 + x, 0.55, -0.12 + x / 2));
    model.userData.mug = mug;
    return standOnLegs(model, 0.62, 0.3, 0.42, oak, { radius: 0.05, splay: 0.06 });
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'inspecting the coffee table', { gap: 0.3 });
    if (pet.model.cat) {
      const { mug } = item.o.userData;
      const start = mug.position.x;
      for (let push = 1; push <= MUG_PUSHES; push++) {
        yield* tapWithPaw(pet, item);
        yield* animateOver(0.25, (progress) => (mug.position.x = start + (push - 1 + progress) * 0.05));
        holdPose(pet, 'sit', pet.yaw, pointOn(item, 0.5, 0.5, 0.2));
        tiltHead(pet, 0.7, 0.3);
        yield seconds(0.7);
      }
      tell(pet, `${pet.data.name} moved it to the very edge, then looked at you.`);
      yield* enjoy(pet, 9);
      mug.position.x = start;
      return;
    }
    holdPose(pet, 'sniff', pet.yaw, pointOn(item, 0.05, 0.5, 0.1));
    yield seconds(1.2);
    setStatus(pet, 'cleaning up');
    for (let crumb = 0; crumb < CRUMBS; crumb++) {
      holdPose(pet, 'eat', pet.yaw, null);
      sound.crunch();
      yield seconds(0.4);
    }
    changeNeed(pet, 'food', 2);
    tell(pet, pick(['No crumbs left behind.', 'Biscuit crumbs: found, filed, eaten.']));
    yield* enjoy(pet, 8);
  },
};

const glassTable = {
  key: 'glasstable',
  name: 'Round glass table',
  price: 40,
  rooms: ['living'],
  width: 1.3,
  depth: 1.3,
  likedBy: { dog: 3, cat: 6 },
  colors: ['#d9b25a', '#33303f', '#c9c2b6'],
  button: 'Look at the flowers',
  build(color) {
    const metal = glossy(color, 0.3);
    const glass = new THREE.MeshStandardMaterial({
      color: '#cfe8ea',
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
    });
    const rim = torus(0.6, 0.022, metal, 0, 0.5, 0);
    const foot = torus(0.42, 0.022, metal, 0, 0.03, 0);
    rim.rotation.x = foot.rotation.x = HALF_PI;
    const model = group(cylinder(0.6, 0.6, 0.025, glass, 0, 0.5, 0, 40), rim, foot);
    for (let i = 0; i < 6; i++) {
      const bar = cylinder(0.016, 0.016, 0.52, metal, 0, 0, 0, 8);
      const turn = (i / 6) * TAU;
      bar.position.set(Math.cos(turn) * 0.51, 0.26, Math.sin(turn) * 0.51);
      bar.rotation.set(Math.sin(turn) * 0.36, 0, -Math.cos(turn) * 0.36);
      model.add(bar);
    }
    model.add(sphere(0.12, glossy('#8fb7c9', 0.25), 0, 0.62, 0, 1, 1.05, 1, 22));
    for (let i = 0; i < 7; i++) {
      const turn = i * 0.9;
      const reach = i ? 0.11 : 0;
      const tint = ['#f28fa5', '#fff4e2', '#f6c544'][i % 3];
      model.add(
        cylinder(
          0.006,
          0.008,
          0.26,
          matte('#6fa75c'),
          Math.cos(turn) * reach * 0.6,
          0.82,
          Math.sin(turn) * reach * 0.6,
          5,
        ),
        sphere(
          0.055,
          matte(tint),
          Math.cos(turn) * reach,
          0.95 + (i % 2) * 0.05,
          Math.sin(turn) * reach,
          1,
          0.8,
          1,
          12,
        ),
      );
    }
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'admiring the flowers', { gap: 0.28 });
    const flowers = pointOn(item, 0, 0.95, 0);
    holdPose(pet, 'sniff', pet.yaw, flowers);
    yield seconds(1.4);
    emitParticles('leaf', flowers, 2, { z: 0.07 });
    holdPose(pet, 'sit', pet.yaw, flowers);
    tiltHead(pet, 1, -0.3);
    yield seconds(1.6);
    tell(
      pet,
      pet.model.cat
        ? `${pet.data.name} has chosen a favorite. It will be on the floor by morning.`
        : `${pet.data.name} breathed in one petal by accident and is pretending it was on purpose.`,
    );
    yield* enjoy(pet, 8);
  },
};

const sideboard = {
  key: 'sideboard',
  name: 'Retro sideboard',
  price: 60,
  rooms: ['living', 'den', 'kitchen'],
  width: 1.95,
  depth: 0.6,
  likedBy: { dog: 5, cat: 6 },
  colors: ['#b0713f', '#7a5238', '#8fb7a3', '#f3e3cc'],
  button: 'Open the cupboard',
  build(color) {
    const body = wood(color);
    const front = wood(shade(color, 0.16));
    const door = group(roundedBox(0.58, 0.5, 0.04, 0.02, front, 0.29, 0, 0));
    door.add(sphere(0.026, brass(), 0.5, 0, 0.035, 1, 1, 0.7, 10));
    door.position.set(-0.9, 0.58, 0.27);
    const toy = sphere(0.1, matte('#e8725a'), -0.62, 0.46, 0.05, 1, 1, 1, 18);
    const model = group(
      roundedBox(1.9, 0.07, 0.56, 0.02, body, 0, 0.89, 0),
      roundedBox(1.9, 0.07, 0.56, 0.02, body, 0, 0.3, 0),
      roundedBox(0.06, 0.6, 0.54, 0.02, body, -0.92, 0.6, 0),
      roundedBox(0.06, 0.6, 0.54, 0.02, body, 0.92, 0.6, 0),
      roundedBox(1.84, 0.54, 0.04, 0.01, matte('#5a3f2c'), 0, 0.6, -0.24),
      roundedBox(0.05, 0.54, 0.5, 0.01, body, -0.3, 0.6, 0),
      door,
      toy,
    );
    for (const y of [0.42, 0.59, 0.76])
      model.add(
        roundedBox(1.12, 0.15, 0.04, 0.02, front, 0.3, y, 0.27),
        roundedBox(0.2, 0.02, 0.03, 0.01, brass(), 0.3, y, 0.3),
      );
    model.add(
      cylinder(0.07, 0.09, 0.26, glossy('#5f9a94', 0.25), 0.62, 1.05, 0, 20),
      roundedBox(0.34, 0.26, 0.03, 0.01, wood('#f3e3cc'), -0.4, 1.06, -0.1),
      extrude(new THREE.Shape().absarc(0, 0, 0.07, 0, TAU), 0.01, matte('#f28fa5')),
    );
    model.children.at(-1).position.set(-0.4, 1.06, -0.075);
    model.userData.door = door;
    model.userData.toy = toy;
    return standOnLegs(model, 0.8, 0.2, 0.28, body, { radius: 0.035, splay: 0.16 });
  },
  *use(pet, item) {
    const { door, toy } = item.o.userData;
    yield* walkToFront(pet, item, 'opening the cupboard', { side: -0.45, gap: 0.34 });
    yield* tapWithPaw(pet, item);
    sound.tone(240, 160, 0.2, 'triangle', 0.08);
    yield* animateOver(0.6, (progress) => (door.rotation.y = -1.9 * progress));
    holdPose(pet, 'sniff', pet.yaw, pointOn(item, -0.6, 0.5, 0));
    yield seconds(1.3);
    toy.visible = false;
    emitParticles('star', pointOn(item, -0.6, 0.6, 0.4), 4);
    sound.pop();
    tell(
      pet,
      pick([
        `${pet.data.name} found the ball you put away in spring.`,
        `So this is where the good toys go. ${pet.data.name} will remember.`,
      ]),
    );
    yield* enjoy(pet, 11, 'star');
    yield* animateOver(0.5, (progress) => (door.rotation.y = -1.9 * (1 - progress)));
    toy.visible = true;
  },
};

const arcLamp = {
  key: 'arclamp',
  name: 'Arc lamp',
  price: 35,
  rooms: ['living', 'den', 'bedroom'],
  width: 0.6,
  depth: 0.6,
  likedBy: { dog: 2, cat: 5 },
  colors: ['#fff1dc', '#f2b84b', '#e59a7c', '#8fb7c9'],
  button: 'Boop the switch',
  build(color) {
    const metal = brass();
    const arc = torus(0.75, 0.02, metal, 0.68, 1.2, 0, Math.PI);
    const bulb = new THREE.MeshBasicMaterial({ color: '#ffe7b0' });
    const light = group(
      sphere(0.27, fabric(color), 0, 0, 0, 1, 0.62, 1, 24),
      cylinder(0.2, 0.2, 0.02, bulb, 0, -0.13, 0, 24),
    );
    light.position.set(1.43, 1.12, 0);
    const model = group(
      cylinder(0.24, 0.27, 0.07, glossy('#efe9df', 0.3), -0.07, 0.035, 0, 30),
      cylinder(0.02, 0.02, 1.2, metal, -0.07, 0.6, 0, 10),
      arc,
      light,
    );
    Object.assign(model.userData, { light: 1, bulb });
    return model;
  },
  *use(pet, item) {
    const { bulb } = item.o.userData;
    yield* walkToFront(pet, item, 'investigating the lamp', { gap: 0.36 });
    try {
      for (const isOn of [false, true, false, true]) {
        yield* tapWithPaw(pet, item);
        bulb.color.set(isOn ? '#ffe7b0' : '#8a7f70');
        sound.tone(isOn ? 900 : 600, isOn ? 1200 : 420, 0.05, 'square', 0.04);
        holdPose(pet, 'sit', pet.yaw, pointOn(item, 1.2, 1, 0));
        tiltHead(pet, 0.7, isOn ? 0.3 : -0.3);
        yield seconds(0.8);
      }
      tell(pet, `On. Off. On. ${pet.data.name} controls the sun now.`);
      yield* enjoy(pet, 8, 'star');
    } finally {
      bulb.color.set('#ffe7b0');
    }
  },
};

const RUG_TUFTS = 150;
const GOLDEN_ANGLE = 2.4;

const fluffyRug = {
  key: 'fluffyrug',
  name: 'Fluffy rug',
  price: 25,
  rooms: ['living', 'bedroom', 'den'],
  width: 2.7,
  depth: 1.9,
  isFlat: true,
  colors: ['#fff6e6', '#f3c9d3', '#cfd9ee', '#d6e3c6'],
  build(color) {
    const wool = [fabric(color), fabric(shade(color, 0.12, '#c98d58'))];
    const base = cylinder(1.28, 1.28, 0.03, wool[0], 0, 0.004, 0, 48);
    base.scale.z = 0.7;
    const model = group(base);
    const tuft = new THREE.SphereGeometry(0.11, 7, 5);
    wool.forEach((material, side) => {
      const tufts = new THREE.InstancedMesh(tuft, material, RUG_TUFTS / 2);
      const place = new THREE.Matrix4();
      for (let i = 0; i < RUG_TUFTS / 2; i++) {
        const n = i * 2 + side;
        const reach = Math.sqrt(n / RUG_TUFTS) * 1.26;
        const turn = n * GOLDEN_ANGLE;
        place.makeScale(1, 0.26, 1).setPosition(Math.cos(turn) * reach, 0.018, Math.sin(turn) * reach * 0.7);
        tufts.setMatrixAt(i, place);
      }
      model.add(tufts);
    });
    return model;
  },
};

export const LIVING_ROOM_STYLES = [
  shellSofa,
  leatherSofa,
  retroSofa,
  farmhouseSofa,
  cloudSofa,
  wingChair,
  beanBag,
  oakTable,
  glassTable,
  sideboard,
  arcLamp,
  fluffyRug,
];
