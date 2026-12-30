/** Kitchen island, fridge, pedal bin. */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { lerp, randomBetween } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { cylinder, group, roundedBox, sphere } from '../../engine/shapes.js';
import { wood } from '../../engine/surface-materials.js';
import { changeNeed } from '../../game/session.js';
import { animateOver, enjoy, leave, pointOn, tapWithPaw, tell, walkToFront } from './furniture-kit.js';
import { climbOn, setStatus } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { glossy } from '../../wardrobe/party-items.js';

/** Hinge angles, in radians. */
const FRIDGE_DOOR_OPEN = -1.7;
const BIN = { lidOpen: -1.1, spread: 0.2, floorHeight: 0.02, throwDistance: 0.55 };

const ISLAND_TOP = 0.86;

const kitchenIsland = {
  key: 'island',
  name: 'Kitchen island',
  price: 80,
  rooms: ['kitchen', 'cafe'],
  width: 2,
  depth: 0.95,
  likedBy: { dog: 7, cat: 7 },
  colors: ['#b5d3c0', '#fff1dc', '#8fb7c9'],
  button: ['Check for crumbs', 'Supervise the cooking'],
  build(color) {
    const model = group(
      roundedBox(1.8, 0.76, 0.76, 0.04, matte(color), 0, 0.4, 0),
      roundedBox(1.98, 0.08, 0.93, 0.03, wood('#d9a56a'), 0, 0.82, 0),
      roundedBox(0.44, 0.03, 0.28, 0.01, wood('#a56f43'), 0.5, 0.875, 0.1),
      sphere(0.065, matte('#e0564c'), 0.58, 0.93, 0.1, 1, 0.9, 1, 14),
      roundedBox(0.13, 0.08, 0.09, 0.02, matte('#f6c544'), 0.42, 0.93, 0.12),
      cylinder(0.15, 0.1, 0.11, matte('#fff6e6'), -0.72, 0.92, -0.18, 22),
    );
    for (const [x, fruit] of [
      [-0.78, '#f0883c'],
      [-0.67, '#7fae6a'],
      [-0.72, '#e0564c'],
    ]) {
      model.add(sphere(0.055, matte(fruit), x, 1, -0.18, 1, 1, 1, 12));
    }
    for (const x of [-0.45, 0.45]) {
      model.add(
        roundedBox(0.8, 0.56, 0.03, 0.02, matte('#fff6e6'), x, 0.42, 0.385),
        roundedBox(0.03, 0.16, 0.03, 0.01, matte('#d9a23c'), x * 0.35, 0.5, 0.42),
      );
    }
    return model;
  },
  *use(pet, item) {
    if (pet.model.cat) {
      yield* climbOn(pet, item, -0.1, 0.05, ISLAND_TOP);
      setStatus(pet, 'supervising the cooking');
      holdPose(pet, 'sit', angleToCamera(pet));
      yield seconds(1.6);
      holdPose(pet, 'five', item.o.rotation.y + HALF_PI, pointOn(item, 0.58, 0.95, 0.1));
      yield seconds(0.6);
      sound.pop();
      tell(pet, `${pet.data.name} is not allowed up there. ${pet.data.name} is up there.`);
      holdPose(pet, 'loaf', angleToCamera(pet) + 0.4);
      yield* enjoy(pet, 9);
      yield seconds(4);
      yield* leave(pet);
      return;
    }
    yield* walkToFront(pet, item, 'checking for crumbs', { side: 0.5, gap: 0.34 });
    holdPose(pet, 'reach', pet.yaw, pointOn(item, 0.45, 0.95, 0.2));
    yield seconds(1.1);
    pet.open(0.3);
    sound.crunch();
    emitParticles('dirt', pointOn(item, 0.42, 0.95, 0.3), 3, { z: 0.05, g: 4 });
    changeNeed(pet, 'food', 5);
    yield seconds(0.5);
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `There was cheese. Was. ${pet.data.name} regrets nothing.`);
    yield* enjoy(pet, 9);
  },
};

const fridge = {
  key: 'fridge',
  name: 'Fridge',
  price: 75,
  rooms: ['kitchen'],
  width: 0.95,
  depth: 0.85,
  likedBy: { dog: 7, cat: 6 },
  colors: ['#a9d6cf', '#f3a9bd', '#fff1dc'],
  button: 'Raid the fridge',
  build(color) {
    const shell = glossy(color);
    const light = new THREE.MeshBasicMaterial({ color: '#fff6d8' });
    const door = group(
      roundedBox(0.86, 1.1, 0.08, 0.04, shell, 0.43, 0, 0),
      roundedBox(0.04, 0.3, 0.04, 0.015, matte('#cfd6dc'), 0.74, 0.18, 0.06),
      sphere(0.03, matte('#e0564c'), 0.3, 0.3, 0.045, 1, 1, 0.4, 8),
      sphere(0.03, matte('#f6c544'), 0.45, 0.18, 0.045, 1, 1, 0.4, 8),
    );
    door.position.set(-0.43, 0.62, 0.36);
    const inside = group(
      roundedBox(0.76, 1, 0.02, 0.01, light, 0, 0.62, 0.3),
      roundedBox(0.76, 0.02, 0.1, 0.005, matte('#cfd6dc'), 0, 0.78, 0.33),
      roundedBox(0.76, 0.02, 0.1, 0.005, matte('#cfd6dc'), 0, 0.48, 0.33),
      cylinder(0.05, 0.05, 0.18, matte('#ffffff'), -0.2, 0.88, 0.34, 12),
      roundedBox(0.16, 0.09, 0.07, 0.02, matte('#f6c544'), 0.12, 0.84, 0.34),
      sphere(0.055, matte('#7fae6a'), -0.12, 0.55, 0.34, 1.2, 0.9, 0.8, 10),
      cylinder(0.045, 0.055, 0.13, matte('#e8725a'), 0.18, 0.56, 0.34, 12),
    );
    inside.visible = false;
    const model = group(
      roundedBox(0.9, 1.8, 0.7, 0.07, shell, 0, 0.93, -0.03),
      roundedBox(0.86, 0.5, 0.08, 0.04, shell, 0, 1.48, 0.36),
      roundedBox(0.04, 0.2, 0.04, 0.015, matte('#cfd6dc'), 0.31, 1.42, 0.42),
      inside,
      door,
    );
    Object.assign(model.userData, { door, inside });
    return model;
  },
  *use(pet, item) {
    const { door, inside } = item.o.userData;
    yield* walkToFront(pet, item, 'raiding the fridge', { gap: 0.5 });
    yield* tapWithPaw(pet, item);
    inside.visible = true;
    try {
      yield* animateOver(0.5, (progress) => (door.rotation.y = lerp(0, FRIDGE_DOOR_OPEN, progress)));
      holdPose(pet, 'snoop', pet.yaw, pointOn(item, 0, 0.7, 0.3));
      yield seconds(1);
      holdPose(pet, 'reach', pet.yaw, pointOn(item, 0.1, 0.8, 0.3));
      pet.open(0.3);
      yield seconds(0.5);
      sound.crunch();
      changeNeed(pet, 'food', 7);
      holdPose(pet, 'sit', angleToCamera(pet));
      tell(pet, `A midnight snack. ${pet.data.name} closes the door after. Mostly.`);
      yield* enjoy(pet, 9);
      yield* animateOver(0.5, (progress) => (door.rotation.y = lerp(FRIDGE_DOOR_OPEN, 0, progress)));
    } finally {
      door.rotation.y = 0;
      inside.visible = false;
    }
  },
};

const RUBBISH_COLORS = ['#f6c544', '#ffffff', '#7fae6a', '#e8725a', '#c98d58'];

const pedalBin = {
  key: 'bin',
  name: 'Pedal bin',
  price: 20,
  rooms: ['kitchen', 'cafe'],
  width: 0.6,
  depth: 0.6,
  likedBy: { dog: 6, cat: 3 },
  colors: ['#e8725a', '#8fb7c9', '#cfd6dc'],
  button: 'Investigate',
  build(color) {
    const lid = group(
      cylinder(0.23, 0.24, 0.05, matte('#cfd6dc'), 0, 0, 0.22, 24),
      sphere(0.03, matte('#8a93a0'), 0, 0.04, 0.22, 1, 0.6, 1, 10),
    );
    lid.position.set(0, 0.64, -0.22);
    const body = group(cylinder(0.23, 0.2, 0.62, matte(color), 0, 0.32, 0, 26), lid);
    const model = group(body, roundedBox(0.14, 0.03, 0.12, 0.01, matte('#5d5a57'), 0, 0.03, 0.27));
    Object.assign(model.userData, { body, lid });
    return model;
  },
  *use(pet, item) {
    const { body, lid } = item.o.userData;
    const rubbish = RUBBISH_COLORS.map((color) => roundedBox(0.07, 0.03, 0.06, 0.012, matte(color), 0, 0, 0));
    yield* walkToFront(pet, item, 'investigating the bin', { gap: 0.36 });
    yield* tapWithPaw(pet, item);
    lid.rotation.x = BIN.lidOpen;
    try {
      holdPose(pet, 'reach', pet.yaw, pointOn(item, 0, 0.7, 0.1));
      yield seconds(1);
      sound.tone(160, 80, 0.2, 'triangle', 0.2);
      const landing = rubbish.map((_, i) => [
        (i - 2) * BIN.spread,
        BIN.floorHeight,
        BIN.throwDistance + randomBetween(0.35),
      ]);
      rubbish.forEach((piece) => item.o.add(piece));
      yield* animateOver(0.45, (progress) => {
        body.rotation.x = lerp(0, 1.25, progress);
        rubbish.forEach((piece, i) => {
          const [x, y, z] = landing[i];
          piece.position.set(x * progress, lerp(0.6, y, progress ** 2), lerp(0.1, z, progress));
          piece.rotation.y = progress * (i + 1);
        });
      });
      yield seconds(0.5);
      setStatus(pet, 'very innocent');
      holdPose(pet, pet.model.cat ? 'groom' : 'sit', angleToCamera(pet) + 0.9);
      tell(pet, `It fell over by itself. ${pet.data.name} saw the whole thing.`);
      yield* enjoy(pet, 8);
      yield seconds(2.5);
    } finally {
      body.rotation.x = 0;
      lid.rotation.x = 0;
      rubbish.forEach((piece) => {
        item.o.remove(piece);
        piece.geometry.dispose();
      });
    }
  },
};

export const KITCHEN_FURNITURE = [kitchenIsland, fridge, pedalBin];
