/** Bunk bed, open dresser, star lamp. */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { lerp, pick, randomBetween } from '../../core/helpers.js';
import { TAU, chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { roomGroup } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { animateOver, enjoy, leave, pointOn, tapWithPaw, tell, walkToFront } from './furniture-kit.js';
import { climbOn, mouthAt, setStatus, slumber, toyMesh } from '../../pets/behavior/furniture-use.js';
import { seniorAmount } from '../../pets/growth/life-stages.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';
import { glossy } from '../../wardrobe/party-items.js';

const SLEEPING_ANGLE = 0.9;
/** How far the body rolls over, in radians. */
const ROLLED = { ontoSide: 1.4, ontoBack: 2.7 };
const STAR_DRIFT = 0.9;
const FADE_SPEED = 6;

/** Heights in meters. A pet whose head is higher than `headroom` doesn't fit between the bunks. */
const BUNK = { low: 0.34, high: 1.3, headroom: 0.78 };

/** Too tall for the bunks, so the floor in front of them has to do. */
function* guardBunks(pet, item) {
  yield* walkToFront(pet, item, 'guarding the bunks', { gap: 0.6 });
  holdPose(pet, 'snoop', pet.yaw, pointOn(item, 0, BUNK.low, 0.3));
  yield seconds(1.4);
  tell(pet, `${pet.data.name} is much too tall for a bunk, and is guarding it instead.`);
  holdPose(pet, 'chin', angleToCamera(pet) + SLEEPING_ANGLE);
  yield* enjoy(pet, 8);
  yield seconds(6);
}

const bunkBed = {
  key: 'bunk',
  name: 'Pet bunk bed',
  price: 95,
  rooms: ['bedroom', 'play'],
  width: 1.95,
  depth: 1.25,
  likedBy: { dog: 6, cat: 8 },
  colors: ['#8fb7c9', '#f3a9bd', '#9cb887'],
  button: 'Pick a bunk',
  build(color) {
    const frame = wood('#d9a56a');
    const sheet = fabric('#fff6e6');
    const model = group();
    for (const x of [-0.92, 0.92]) {
      for (const z of [-0.55, 0.55]) model.add(cylinder(0.05, 0.05, 1.62, frame, x, 0.81, z, 12));
      model.add(roundedBox(0.05, 0.2, 1.1, 0.02, frame, x, 1.45, 0));
    }
    for (const level of [BUNK.low, BUNK.high]) {
      model.add(
        roundedBox(1.86, 0.1, 1.14, 0.03, frame, 0, level - 0.16, 0),
        roundedBox(1.76, 0.14, 1.04, 0.06, sheet, 0, level - 0.07, 0),
        roundedBox(1.05, 0.05, 1.08, 0.025, fabric(color), 0.33, level - 0.01, 0),
        roundedBox(0.36, 0.12, 0.7, 0.055, fabric(color), -0.68, level + 0.04, 0),
      );
    }
    model.add(roundedBox(1.86, 0.09, 0.04, 0.02, frame, 0, 1.5, -0.55));
    for (let step = 0; step < 4; step++) {
      model.add(roundedBox(0.36, 0.05, 0.05, 0.02, frame, -0.66, 0.4 + step * 0.27, 0.6));
    }
    for (const x of [-0.85, -0.47]) model.add(roundedBox(0.045, 1.3, 0.045, 0.02, frame, x, 0.66, 0.6));
    return model;
  },
  *use(pet, item) {
    if (pet.headPos().y > BUNK.headroom) return yield* guardBunks(pet, item);
    const prefersHeight = pet.model.cat || chance(0.35);
    const isTop = prefersHeight && seniorAmount(pet.data) === 0;
    yield* climbOn(pet, item, 0.25, 0, isTop ? BUNK.high : BUNK.low);
    setStatus(pet, isTop ? 'in the top bunk' : 'in the bottom bunk');
    holdPose(pet, 'lie', item.o.rotation.y + SLEEPING_ANGLE);
    tell(
      pet,
      isTop
        ? `Top bunk! ${pet.data.name} can see everything from up there.`
        : `${pet.data.name} called the bottom bunk.`,
    );
    yield* enjoy(pet, 8);
    yield* slumber(pet, randomBetween(26, 14), item.o.rotation.y + SLEEPING_ANGLE);
    yield* leave(pet);
  },
};

const DRAWER_HEIGHT = 0.42;

const dresser = {
  key: 'dresser',
  name: 'Open dresser',
  price: 50,
  rooms: ['bedroom', 'den'],
  width: 1.3,
  depth: 1.05,
  likedBy: { dog: 4, cat: 9 },
  colors: ['#fff1dc', '#c98d58', '#b5d3c0'],
  button: ['Steal a sock', 'Nap in the drawer'],
  build(color) {
    const body = wood(color);
    const front = matte('#fff6e6');
    const model = group(roundedBox(1.24, 1.1, 0.5, 0.05, body, 0, 0.58, -0.25));
    for (const [y, isOpen] of [
      [0.9, false],
      [0.58, false],
      [0.26, true],
    ]) {
      const z = isOpen ? 0.48 : 0.01;
      model.add(roundedBox(1.12, 0.27, 0.05, 0.02, front, 0, y, z));
      for (const x of [-0.28, 0.28])
        model.add(sphere(0.032, matte('#d9a23c'), x, y, z + 0.04, 1, 1, 0.8, 10));
    }
    model.add(
      roundedBox(1.06, 0.04, 0.5, 0.01, body, 0, 0.16, 0.24),
      roundedBox(0.04, 0.22, 0.5, 0.01, body, -0.53, 0.25, 0.24),
      roundedBox(0.04, 0.22, 0.5, 0.01, body, 0.53, 0.25, 0.24),
      roundedBox(0.98, 0.14, 0.42, 0.06, fabric('#c9b6f0'), 0, 0.26, 0.24),
      cylinder(0.07, 0.09, 0.2, matte('#e8725a'), 0.4, 1.23, -0.25, 16),
      sphere(0.13, matte('#7fae6a'), 0.4, 1.42, -0.25, 1, 1.1, 1, 12),
    );
    return model;
  },
  *use(pet, item) {
    if (pet.model.cat) {
      yield* climbOn(pet, item, 0, 0.24, DRAWER_HEIGHT);
      setStatus(pet, 'folded away neatly');
      holdPose(pet, 'loaf', item.o.rotation.y + SLEEPING_ANGLE);
      tell(pet, `${pet.data.name} is in the sock drawer now. The socks will manage.`);
      yield* enjoy(pet, 10);
      yield* slumber(pet, randomBetween(24, 12), item.o.rotation.y + SLEEPING_ANGLE);
      yield* leave(pet);
      return;
    }
    yield* walkToFront(pet, item, 'after the socks');
    holdPose(pet, 'sniff', pet.yaw, pointOn(item, 0, 0.4, 0.3));
    yield seconds(0.9);
    pet.toy = toyMesh('sock');
    roomGroup.add(pet.toy);
    holdPose(pet, 'bow', angleToCamera(pet));
    sound.pop();
    yield* animateOver(2, () => pet.toy.position.copy(mouthAt(pet)));
    tell(pet, `${pet.data.name} has a sock and would like you to know about it.`);
    yield* enjoy(pet, 10);
  },
};

const STAR_COUNT = 26;
const STAR_SHOW_SECONDS = 11;

function createStars(item) {
  const sky = group();
  const colors = ['#fff3b0', '#ffd6e8', '#cfe8ff'];
  for (let i = 0; i < STAR_COUNT; i++) {
    const material = new THREE.MeshBasicMaterial({ color: pick(colors), transparent: true, opacity: 0 });
    const star = sphere(randomBetween(0.035, 0.015), material, 0, 0, 0, 1, 1, 1, 6);
    const turn = (i / STAR_COUNT) * TAU;
    const reach = randomBetween(2.4, 0.7);
    star.position.set(Math.cos(turn) * reach, randomBetween(2.5, 1.2), Math.sin(turn) * reach * 0.6);
    star.userData.twinkle = randomBetween(TAU);
    sky.add(star);
  }
  sky.position.set(item.o.position.x, 0, Math.max(item.o.position.z, roomState.backZ + 1.6));
  return sky;
}

const starLamp = {
  key: 'starlamp',
  name: 'Star lamp',
  price: 45,
  rooms: ['bedroom', 'den', 'play'],
  width: 0.55,
  depth: 0.55,
  likedBy: { dog: 5, cat: 6 },
  colors: ['#b7a3d0', '#8fc7f0', '#f3a9bd'],
  button: 'Switch on the stars',
  build(color) {
    const glow = new THREE.MeshBasicMaterial({ color: '#fff0b8' });
    const dome = sphere(0.19, glossy(color), 0, 0.42, 0, 1, 0.95, 1, 20);
    const model = group(cylinder(0.16, 0.2, 0.24, matte('#fff6e6'), 0, 0.12, 0, 20), dome);
    for (let i = 0; i < 9; i++) {
      const turn = i * 2.4;
      const lift = 0.36 + (i % 3) * 0.08;
      model.add(sphere(0.02, glow, Math.cos(turn) * 0.18, lift, Math.sin(turn) * 0.18, 1, 1, 1, 8));
    }
    model.userData.dome = dome;
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'switching on the stars');
    yield* tapWithPaw(pet, item);
    const sky = createStars(item);
    roomGroup.add(sky);
    try {
      holdPose(pet, 'lie', angleToCamera(pet) + 0.4);
      pet.sideRollAngle = pet.model.cat ? ROLLED.ontoSide : ROLLED.ontoBack;
      setStatus(pet, 'watching the stars');
      tell(pet, `Stars all over the ceiling. ${pet.data.name} is trying to count them.`);
      yield* animateOver(STAR_SHOW_SECONDS, (progress) => {
        sky.rotation.y = progress * STAR_DRIFT;
        const fade = Math.min(1, progress * FADE_SPEED, (1 - progress) * FADE_SPEED);
        for (const star of sky.children) {
          star.material.opacity =
            fade * lerp(0.45, 1, (Math.sin(progress * 40 + star.userData.twinkle) + 1) / 2);
        }
      });
      pet.sideRollAngle = 0;
      yield* enjoy(pet, 11, 'star');
    } finally {
      pet.sideRollAngle = 0;
      roomGroup.remove(sky);
      sky.traverse((part) => {
        part.geometry?.dispose();
        part.material?.dispose();
      });
    }
  },
  animate({ dome }, dt) {
    dome.rotation.y += dt * 0.3;
  },
};

export const BEDROOM_FURNITURE = [bunkBed, dresser, starLamp];
