/** Beds, bedside pieces and a blanket chest in different styles for the bedroom. */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { cylinder, extrude, group, roundedBox, sphere, starShape } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { changeNeed } from '../../game/session.js';
import { animateOver, enjoy, pointOn, tapWithPaw, tell, tiltHead, walkToFront } from './furniture-kit.js';
import { addButtons, bedding, brass, cushion, roll, shade, standOnLegs } from './shapes-for-furniture.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';

const bed = (details) => ({
  rooms: ['bedroom'],
  width: 2.5,
  depth: 2.35,
  height: 0.66,
  seats: [
    [0.5, 0.2],
    [-0.5, 0.35],
  ],
  likedBy: { dog: 7, cat: 8 },
  isForResting: true,
  button: 'Climb into bed',
  ...details,
});

const sleighBed = bed({
  key: 'sleighbed',
  name: 'Sleigh bed',
  price: 95,
  colors: ['#c96f63', '#7f9fc4', '#9cb887', '#b7a3d0'],
  build(color) {
    const oak = wood('#8a5530');
    const model = group(bedding(color), roundedBox(2.35, 0.3, 2.1, 0.05, oak, 0, 0.27, 0));
    for (const [z, top, lean] of [
      [-1.08, 1.12, -0.16],
      [1.08, 0.72, 0.16],
    ]) {
      const board = roundedBox(2.4, top - 0.1, 0.1, 0.04, oak, 0, top / 2 + 0.05, z);
      board.rotation.x = lean;
      model.add(board, roll(0.09, 2.42, oak, 0, top + 0.04, z * 1.08));
    }
    return standOnLegs(model, 1.08, 0.95, 0.14, oak, { radius: 0.06 });
  },
});

const BRASS_BARS = 9;

const brassBed = bed({
  key: 'brassbed',
  name: 'Brass bed',
  price: 90,
  colors: ['#f3c9d3', '#fff1dc', '#a9c4d6', '#cfe0c0'],
  build(color) {
    const metal = brass();
    const model = group(bedding(color), roundedBox(2.3, 0.08, 2.1, 0.03, metal, 0, 0.32, 0));
    for (const [z, height] of [
      [-1.1, 1.3],
      [1.1, 0.82],
    ]) {
      for (const x of [-1.18, 1.18])
        model.add(
          cylinder(0.035, 0.035, height, metal, x, height / 2, z, 14),
          sphere(0.065, metal, x, height + 0.03, z, 1, 1, 1, 16),
        );
      model.add(roll(0.026, 2.36, metal, 0, height - 0.12, z), roll(0.026, 2.36, metal, 0, 0.4, z));
      for (let i = 0; i < BRASS_BARS; i++) {
        const x = (i / (BRASS_BARS - 1) - 0.5) * 2;
        const arch = height - 0.12 + Math.cos((x * HALF_PI) / 1.18) * (z < 0 ? 0.22 : 0);
        model.add(cylinder(0.014, 0.014, arch - 0.4, metal, x, 0.4 + (arch - 0.4) / 2, z, 8));
        if (z < 0) model.add(sphere(0.03, metal, x, arch, z, 1, 1, 1, 10));
      }
    }
    return model;
  },
});

const lowBed = bed({
  key: 'lowbed',
  name: 'Low wooden bed',
  price: 80,
  width: 2.7,
  height: 0.46,
  colors: ['#8fa79a', '#d9b48f', '#5a6b84', '#e59a7c'],
  build(color) {
    const pine = wood('#d3a873');
    const model = group(
      roundedBox(2.65, 0.14, 2.3, 0.04, pine, 0, 0.13, 0),
      bedding(color, { y: 0.24 }),
      cushion(0.42, shade(color, 0.3), 0, 0.68, -0.52),
    );
    for (let i = 0; i < 9; i++)
      model.add(roundedBox(0.2, 0.72, 0.06, 0.02, pine, -1.14 + i * 0.285, 0.56, -1.12));
    model.add(roundedBox(2.65, 0.08, 0.1, 0.03, pine, 0, 0.94, -1.12));
    return model;
  },
});

const cloudBed = bed({
  key: 'cloudbed',
  name: 'Tufted bed',
  price: 100,
  colors: ['#c9b8e8', '#e9b9c4', '#9fbfd0', '#e6d3b3'],
  build(color) {
    const cover = fabric(color);
    const model = group(bedding(shade(color, 0.45)), roundedBox(2.4, 0.34, 2.15, 0.1, cover, 0, 0.27, 0));
    for (let i = 0; i < 7; i++) {
      const along = i / 3 - 1;
      const height = 1.42 - along * along * 0.24;
      model.add(
        roundedBox(0.36, height - 0.3, 0.2, 0.1, cover, along * 1.05, 0.3 + (height - 0.3) / 2, -1.06),
      );
    }
    addButtons(model, brass(), { width: 2.1, bottom: 0.84, top: 1.16, z: -0.955, columns: 7, rows: 1 });
    model.add(roundedBox(1.1, 0.1, 0.42, 0.05, fabric('#fffaf0'), 0, 0.72, 0.86));
    return standOnLegs(model, 1.02, 0.92, 0.12, brass(), { radius: 0.04 });
  },
});

const QUILT = {
  columns: 6,
  rows: 4,
  colors: ['#e8948a', '#f6d48a', '#9cc4cf', '#b7cf9a', '#fff6e6', '#cbb3df'],
};

const cottageBed = bed({
  key: 'cottagebed',
  name: 'Patchwork cottage bed',
  price: 85,
  colors: ['#fffaf0', '#a9c4b4', '#a9c4d6', '#d9a27c'],
  build(color) {
    const paint = wood(color);
    const model = group(bedding('#fff1dc'), roundedBox(2.35, 0.24, 2.12, 0.04, paint, 0, 0.3, 0));
    for (let column = 0; column < QUILT.columns; column++)
      for (let row = 0; row < QUILT.rows; row++) {
        const tint = QUILT.colors[(column * 2 + row * 3) % QUILT.colors.length];
        const x = (column - (QUILT.columns - 1) / 2) * 0.375;
        model.add(roundedBox(0.37, 0.05, 0.36, 0.022, fabric(tint), x, 0.69, -0.18 + row * 0.365));
      }
    for (const [z, top] of [
      [-1.1, 1.15],
      [1.1, 0.72],
    ]) {
      for (let i = 0; i < 8; i++)
        model.add(roundedBox(0.28, top - 0.32, 0.06, 0.02, paint, -1.01 + i * 0.289, 0.2 + top / 2, z));
      model.add(roundedBox(2.4, 0.09, 0.12, 0.03, paint, 0, top + 0.06, z));
      for (const x of [-1.18, 1.18])
        model.add(
          roundedBox(0.11, top + 0.12, 0.11, 0.03, paint, x, (top + 0.12) / 2, z),
          sphere(0.075, paint, x, top + 0.17, z, 1, 1, 1, 14),
        );
    }
    return model;
  },
});

const bench = bed({
  key: 'bedbench',
  name: 'Padded bench',
  price: 30,
  rooms: ['bedroom', 'living'],
  width: 1.6,
  depth: 0.7,
  height: 0.5,
  seats: [[0, 0]],
  likedBy: { dog: 6, cat: 6 },
  colors: ['#8fb7a3', '#e0a3b2', '#c9a06a', '#7f86c4'],
  button: 'Hop up',
  build(color) {
    const model = group(
      roundedBox(1.55, 0.2, 0.62, 0.09, fabric(color), 0, 0.4, 0),
      roundedBox(1.5, 0.05, 0.58, 0.02, brass(), 0, 0.29, 0),
      roll(0.1, 0.62, fabric(shade(color, 0.3)), -0.7, 0.55, 0, true),
      roll(0.1, 0.62, fabric(shade(color, 0.3)), 0.7, 0.55, 0, true),
    );
    return standOnLegs(model, 0.64, 0.22, 0.28, brass(), { radius: 0.03, splay: 0.12 });
  },
});

const ALARM = { rings: 6, gap: 0.16 };

const nightstand = {
  key: 'nightstand',
  name: 'Nightstand',
  price: 30,
  rooms: ['bedroom'],
  width: 0.75,
  depth: 0.6,
  likedBy: { dog: 3, cat: 7 },
  colors: ['#b57743', '#fffaf0', '#a9c4b4', '#5b4536'],
  button: 'Set off the alarm clock',
  build(color) {
    const body = wood(color);
    const clockModel = group(
      cylinder(0.075, 0.075, 0.05, matte('#e8604a'), 0, 0.09, 0, 22),
      cylinder(0.06, 0.06, 0.054, matte('#fffaf0'), 0, 0.09, 0.002, 22),
    );
    for (const child of clockModel.children) child.rotation.x = HALF_PI;
    for (const x of [-0.05, 0.05]) clockModel.add(sphere(0.026, brass(), x, 0.17, 0, 1, 1, 1, 10));
    clockModel.position.set(0.2, 0.68, 0.14);
    const model = group(
      roundedBox(0.7, 0.06, 0.55, 0.025, body, 0, 0.65, 0),
      roundedBox(0.62, 0.42, 0.48, 0.03, body, 0, 0.42, 0),
      roundedBox(0.52, 0.15, 0.03, 0.015, wood(shade(color, 0.2)), 0, 0.52, 0.245),
      roundedBox(0.52, 0.15, 0.03, 0.015, wood(shade(color, 0.2)), 0, 0.33, 0.245),
      sphere(0.024, brass(), 0, 0.52, 0.27),
      sphere(0.024, brass(), 0, 0.33, 0.27),
      cylinder(0.05, 0.08, 0.16, matte('#8fb7c9'), -0.16, 0.76, -0.04, 18),
      cylinder(0.11, 0.17, 0.2, new THREE.MeshBasicMaterial({ color: '#ffe6b5' }), -0.16, 0.95, -0.04, 24),
      clockModel,
    );
    Object.assign(model.userData, { light: 1, clockModel });
    return standOnLegs(model, 0.27, 0.19, 0.22, body, { radius: 0.03 });
  },
  *use(pet, item) {
    const { clockModel } = item.o.userData;
    yield* walkToFront(pet, item, 'looking at the clock', { gap: 0.32 });
    yield* tapWithPaw(pet, item);
    try {
      for (let ring = 0; ring < ALARM.rings; ring++) {
        clockModel.rotation.z = ring % 2 ? 0.2 : -0.2;
        sound.tone(1300, 1300, 0.07, 'triangle', 0.05);
        yield seconds(ALARM.gap);
      }
    } finally {
      clockModel.rotation.z = 0;
    }
    pet.hop(0.24);
    pet.tw = 0.3;
    yield seconds(0.7);
    yield* tapWithPaw(pet, item);
    holdPose(pet, 'sit', pet.yaw, pointOn(item, 0.2, 0.75, 0.1));
    tiltHead(pet, 0.9, 0.3);
    tell(pet, `It is breakfast o’clock. ${pet.data.name} has just decided.`);
    yield* enjoy(pet, 8, 'star');
  },
};

const LID_OPEN = -1.15;

const blanketChest = {
  key: 'blanketchest',
  name: 'Blanket chest',
  price: 45,
  rooms: ['bedroom', 'living'],
  width: 1.45,
  depth: 0.75,
  likedBy: { dog: 6, cat: 7 },
  colors: ['#a56f43', '#fff1dc', '#8fb7a3', '#d98f9f'],
  button: 'Pull out a blanket',
  build(color) {
    const body = wood(color);
    const lid = group(
      roundedBox(1.42, 0.12, 0.7, 0.05, wood(shade(color, 0.12)), 0, 0.03, 0.34),
      roundedBox(0.14, 0.09, 0.03, 0.01, brass(), 0, 0, 0.7),
    );
    lid.position.set(0, 0.52, -0.34);
    const blanket = group(
      roundedBox(0.95, 0.12, 0.46, 0.05, fabric('#f3a9bd'), 0, 0, 0),
      roundedBox(0.95, 0.1, 0.44, 0.05, fabric('#fff6e6'), 0, 0.1, 0),
    );
    blanket.position.set(0, 0.36, 0);
    const model = group(
      roundedBox(1.38, 0.46, 0.05, 0.02, body, 0, 0.28, 0.32),
      roundedBox(1.38, 0.46, 0.05, 0.02, body, 0, 0.28, -0.32),
      roundedBox(0.05, 0.46, 0.66, 0.02, body, -0.67, 0.28, 0),
      roundedBox(0.05, 0.46, 0.66, 0.02, body, 0.67, 0.28, 0),
      roundedBox(1.36, 0.05, 0.66, 0.02, body, 0, 0.07, 0),
      lid,
      blanket,
    );
    const paw = extrude(starShape(0.09), 0.015, matte('#fffaf0'));
    paw.position.set(0, 0.28, 0.345);
    model.add(paw);
    Object.assign(model.userData, { lid, blanket });
    return model;
  },
  *use(pet, item) {
    const { lid, blanket } = item.o.userData;
    const home = blanket.position.clone();
    yield* walkToFront(pet, item, 'after a blanket', { gap: 0.55 });
    yield* tapWithPaw(pet, item);
    try {
      yield* animateOver(0.5, (progress) => (lid.rotation.x = LID_OPEN * progress));
      holdPose(pet, pet.model.cat ? 'five' : 'gnaw', pet.yaw, pointOn(item, 0, 0.5, 0));
      setStatus(pet, 'making it cozy');
      yield* animateOver(0.9, (progress) =>
        blanket.position.set(
          0,
          home.y + Math.sin(progress * Math.PI) * 0.55 - progress * 0.28,
          progress * 0.62,
        ),
      );
      sound.pop();
      holdPose(pet, 'dig', pet.yaw);
      pet.wiggleTimer = 0.8;
      yield seconds(1.2);
      holdPose(pet, 'lie', pet.yaw);
      yield seconds(2.4);
      changeNeed(pet, 'energy', 6);
      tell(pet, `One blanket was enough. ${pet.data.name} wanted this exact one.`);
      yield* enjoy(pet, 11);
      yield* animateOver(0.5, (progress) => (lid.rotation.x = LID_OPEN * (1 - progress)));
    } finally {
      blanket.position.copy(home);
      lid.rotation.x = 0;
    }
  },
};

const moonRug = {
  key: 'moonrug',
  name: 'Moon and stars rug',
  price: 20,
  rooms: ['bedroom', 'play'],
  width: 2.2,
  depth: 2.2,
  isFlat: true,
  colors: ['#5f6fa8', '#8e79cf', '#3f5a6b', '#d98f9f'],
  build(color) {
    const cream = fabric('#fff1c9');
    const crescent = new THREE.Shape();
    crescent.absarc(0, 0, 0.46, 0.9, 5.4);
    crescent.absarc(0.2, 0, 0.36, 5, 1.3, true);
    const inlay = extrude(crescent, 0.006, cream);
    inlay.rotation.x = -HALF_PI;
    inlay.position.set(-0.1, 0.02, 0);
    const model = group(cylinder(1.08, 1.08, 0.03, fabric(color), 0, 0.004, 0, 52), inlay);
    for (const [x, z, size] of [
      [0.55, -0.45, 0.13],
      [0.62, 0.35, 0.09],
      [-0.62, -0.55, 0.08],
      [0.28, 0.72, 0.07],
      [-0.55, 0.62, 0.1],
      [0.2, -0.78, 0.07],
    ]) {
      const star = extrude(starShape(size), 0.006, cream);
      star.rotation.x = -HALF_PI;
      star.position.set(x, 0.02, z);
      model.add(star);
    }
    return model;
  },
};

export const BEDROOM_STYLES = [
  sleighBed,
  brassBed,
  lowBed,
  cloudBed,
  cottageBed,
  bench,
  nightstand,
  blanketChest,
  moonRug,
];
