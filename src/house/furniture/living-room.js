/** Corner sofa, snack table, storage ottoman. */
import { sound } from '../../audio/sound-effects.js';
import { lerp, pick } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { roomGroup } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { changeNeed } from '../../game/session.js';
import { animateOver, enjoy, pointOn, tapWithPaw, tell, tiltHead, walkToFront } from './furniture-kit.js';
import { RESTING_ACTIONS } from '../object-actions.js';
import { FURNITURE_USES, mouthAt, setStatus, toyMesh } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';

const cornerSofa = {
  key: 'cornersofa',
  name: 'Corner sofa',
  price: 110,
  rooms: ['living', 'den'],
  width: 3.1,
  depth: 1.95,
  height: 0.7,
  seats: [
    [-0.75, -0.35],
    [1.02, 0.35],
  ],
  likedBy: { dog: 8, cat: 7 },
  colors: ['#7fa8b8', '#e59a7c', '#9cb887', '#b7a3d0'],
  button: 'Lounge',
  actions: RESTING_ACTIONS,
  build(color) {
    const cover = fabric(color);
    const cushions = fabric('#fff1dc');
    const legs = wood('#8a5f3c');
    const model = group(
      roundedBox(3.05, 0.34, 1.05, 0.1, cover, 0, 0.3, -0.42),
      roundedBox(1.05, 0.34, 1.85, 0.1, cover, 1, 0.3, 0),
      roundedBox(3.05, 0.72, 0.26, 0.12, cover, 0, 0.72, -0.84),
      roundedBox(0.26, 0.56, 1.05, 0.11, cover, -1.4, 0.56, -0.42),
      roundedBox(0.26, 0.72, 1.85, 0.12, cover, 1.4, 0.7, 0),
      roundedBox(1.22, 0.2, 0.8, 0.09, cushions, -0.66, 0.56, -0.32),
      roundedBox(0.8, 0.2, 1.6, 0.09, cushions, 0.88, 0.56, 0.06),
      roundedBox(0.46, 0.42, 0.16, 0.08, fabric('#f6c544'), -1, 0.84, -0.6),
      roundedBox(0.46, 0.42, 0.16, 0.08, fabric('#e8725a'), 1.1, 0.84, -0.62),
    );
    for (const [x, z] of [
      [-1.38, -0.8],
      [-1.38, 0],
      [1.38, -0.8],
      [1.38, 0.8],
      [0.6, 0.8],
    ]) {
      model.add(cylinder(0.04, 0.03, 0.14, legs, x, 0.07, z, 10));
    }
    return model;
  },
  use: (pet, item, quiet, seat) => FURNITURE_USES.rest(pet, item, quiet, seat),
};

const snackTable = {
  key: 'snacktable',
  name: 'Movie snack table',
  price: 40,
  rooms: ['living', 'den'],
  width: 1.45,
  depth: 0.8,
  likedBy: { dog: 7, cat: 4 },
  colors: ['#c98d58', '#fff1dc', '#7a5138'],
  button: 'Sneak some popcorn',
  build(color) {
    const top = wood(color);
    const popcorn = matte('#fff0c2');
    const model = group(
      roundedBox(1.4, 0.07, 0.74, 0.03, top, 0, 0.42, 0),
      roundedBox(1.2, 0.04, 0.56, 0.02, top, 0, 0.16, 0),
      cylinder(0.17, 0.12, 0.15, matte('#e8604a'), 0.12, 0.53, 0.1, 24),
      roundedBox(0.24, 0.03, 0.17, 0.01, matte('#58b0c4'), -0.42, 0.47, -0.08),
      roundedBox(0.22, 0.03, 0.16, 0.01, matte('#f6c544'), -0.4, 0.5, -0.07),
    );
    for (const x of [-0.6, 0.6]) {
      for (const z of [-0.28, 0.28]) model.add(cylinder(0.035, 0.028, 0.4, top, x, 0.2, z, 10));
    }
    for (let i = 0; i < 16; i++) {
      const turn = i * 2.4;
      const reach = 0.035 * Math.sqrt(i);
      model.add(
        sphere(
          0.032,
          popcorn,
          0.12 + Math.cos(turn) * reach,
          0.62,
          0.1 + Math.sin(turn) * reach,
          1,
          0.85,
          1,
          7,
        ),
      );
    }
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'planning something', { side: 0.12, gap: 0.32 });
    yield seconds(0.7);
    for (const side of [0.5, -0.5]) {
      tiltHead(pet, 0.6, side * 0.6);
      yield seconds(0.6);
    }
    setStatus(pet, 'stealing popcorn');
    holdPose(pet, 'reach', pet.yaw, pointOn(item, 0.12, 0.6, 0.1));
    pet.open(0.3);
    yield seconds(0.4);
    for (let bite = 0; bite < 3; bite++) {
      sound.crunch();
      emitParticles('dirt', pointOn(item, 0.12, 0.64, 0.15), 3, { z: 0.05, g: 4, vy: 1.2 });
      yield seconds(0.3);
    }
    changeNeed(pet, 'food', 4);
    holdPose(pet, 'sit', angleToCamera(pet) + 0.5);
    yield seconds(0.7);
    pet.slowBlink();
    tell(pet, `${pet.data.name} has no idea where the popcorn went.`);
    yield* enjoy(pet, 7);
  },
};

const OTTOMAN_TOYS = ['plush', 'bone', 'sock'];

const ottoman = {
  key: 'ottoman',
  name: 'Toy ottoman',
  price: 45,
  rooms: ['living', 'bedroom', 'play'],
  width: 1.05,
  depth: 0.9,
  likedBy: { dog: 7, cat: 5 },
  colors: ['#e59a7c', '#8fb7c9', '#c9b6f0'],
  button: 'Open it',
  build(color) {
    const cover = fabric(color);
    const lid = group(
      roundedBox(0.98, 0.14, 0.82, 0.06, cover, 0, 0.04, 0.41),
      sphere(0.03, matte('#fff6e6'), 0, 0.11, 0.41, 1, 0.5, 1, 10),
    );
    lid.position.set(0, 0.42, -0.41);
    const model = group(
      roundedBox(0.94, 0.38, 0.78, 0.05, cover, 0, 0.22, 0),
      roundedBox(0.8, 0.02, 0.64, 0.01, matte('#5b4536'), 0, 0.415, 0),
      lid,
    );
    model.userData.lid = lid;
    return model;
  },
  *use(pet, item) {
    const { lid } = item.o.userData;
    yield* walkToFront(pet, item, 'opening the toy box');
    yield* tapWithPaw(pet, item);
    yield* animateOver(0.4, (progress) => (lid.rotation.x = lerp(0, -1.25, progress)));
    try {
      setStatus(pet, 'choosing a toy');
      holdPose(pet, pet.model.cat ? 'reach' : 'dig', pet.yaw, pointOn(item, 0, 0.45, 0));
      yield seconds(1.5);
      const kind = pick(OTTOMAN_TOYS);
      pet.toy = toyMesh(kind);
      roomGroup.add(pet.toy);
      holdPose(pet, 'sit', angleToCamera(pet));
      yield* animateOver(1.8, () => pet.toy.position.copy(mouthAt(pet)));
      tell(
        pet,
        kind === 'sock'
          ? `${pet.data.name} found a sock. The best toy of all.`
          : `${pet.data.name} picked a favorite.`,
      );
      yield* enjoy(pet, 9);
    } finally {
      lid.rotation.x = 0;
    }
  },
};

export const LIVING_ROOM_FURNITURE = [cornerSofa, snackTable, ottoman];
