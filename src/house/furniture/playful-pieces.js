/** Toy railway, building blocks, bouncy castle, sparkle tree and bird feeder. */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { lerp, pick, randomBetween } from '../../core/helpers.js';
import { HALF_PI, TAU, seconds } from '../../core/units.js';
import { birdModel } from '../../creatures/small-wildlife.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { cylinder, extrude, group, roundedBox, sphere, starShape, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { animateOver, enjoy, leave, pointOn, tapWithPaw, tell, walkToFront } from './furniture-kit.js';
import { chatter, climbOn, setStatus } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { coneModel } from '../../wardrobe/hats.js';
import { glossy } from '../../wardrobe/party-items.js';

const TRACK = { radiusX: 0.78, radiusZ: 0.52, cars: 3, spacing: 0.3, speed: { idle: 0.5, fast: 1.9 } };

const toyRailway = {
  key: 'railway',
  name: 'Toy railway',
  price: 75,
  rooms: ['play', 'living'],
  width: 2,
  depth: 1.45,
  likedBy: { dog: 6, cat: 9 },
  colors: ['#e8725a', '#5fa9c8', '#7fae6a'],
  button: 'Chase the train',
  build(color) {
    const model = group(roundedBox(1.95, 0.06, 1.4, 0.03, fabric('#a9cf8e'), 0, 0.03, 0));
    for (let i = 0; i < 34; i++) {
      const turn = (i / 34) * TAU;
      const sleeper = roundedBox(0.14, 0.014, 0.035, 0.004, wood('#8a6242'), 0, 0, 0);
      sleeper.position.set(Math.cos(turn) * TRACK.radiusX, 0.066, Math.sin(turn) * TRACK.radiusZ);
      sleeper.rotation.y = -turn;
      model.add(sleeper);
    }
    for (const gap of [-0.04, 0.04]) {
      const rail = torus(1, 0.012, glossy('#aab3bc', 0.3), 0, 0.078, 0);
      rail.rotation.x = HALF_PI;
      rail.scale.set(TRACK.radiusX + gap, TRACK.radiusZ + gap, 1);
      model.add(rail);
    }
    const cars = Array.from({ length: TRACK.cars }, (_, i) => {
      const paint = glossy(i ? ['#f6c544', '#8ec9cf'][i - 1] : color, 0.35);
      const car = group(roundedBox(0.13, 0.09, 0.22, 0.02, paint, 0, 0.075, 0));
      if (!i)
        car.add(
          cylinder(0.022, 0.016, 0.07, matte('#3f4a5a'), 0, 0.15, 0.06, 10),
          roundedBox(0.13, 0.08, 0.08, 0.015, paint, 0, 0.15, -0.06),
        );
      for (const x of [-0.06, 0.06])
        for (const z of [-0.06, 0.06]) {
          const wheel = cylinder(0.026, 0.026, 0.016, matte('#3f4a5a'), x, 0.026, z, 12);
          wheel.rotation.z = HALF_PI;
          car.add(wheel);
        }
      model.add(car);
      return car;
    });
    model.add(
      group(
        roundedBox(0.3, 0.2, 0.2, 0.02, matte('#fff3da'), 0, 0.16, 0),
        coneModel(0.22, 0.14, matte('#e8725a'), 0, 0.33, 0, 4),
      ),
      ...[-0.32, 0.36].map((x) => coneModel(0.1, 0.26, fabric('#5f9e57'), x, 0.22, x * 0.4, 10)),
    );
    Object.assign(model.userData, { cars, along: 0, speed: TRACK.speed.idle });
    return model;
  },
  *use(pet, item) {
    const parts = item.o.userData;
    yield* walkToFront(pet, item, 'watching the train', { gap: 0.36 });
    try {
      parts.speed = TRACK.speed.fast;
      sound.tone(880, 920, 0.25, 'triangle', 0.1);
      for (let pounce = 0; pounce < 4; pounce++) {
        for (let time = 0; time < 1.1; time += 0.1) {
          const { x, z } = parts.cars[0].position;
          holdPose(pet, pet.model.cat ? 'crouch' : 'bow', pet.yaw, pointOn(item, x, 0.1, z));
          pet.wiggleTimer = 0.2;
          yield seconds(0.1);
        }
        yield* tapWithPaw(pet, item);
        parts.speed *= pounce === 2 ? 0 : 1.12;
        if (!parts.speed) {
          tell(pet, `The ten fifteen has been stopped by a paw.`);
          yield seconds(1.6);
          parts.speed = TRACK.speed.fast;
        }
      }
      yield* enjoy(pet, 13);
    } finally {
      parts.speed = TRACK.speed.idle;
    }
  },
  animate(parts, dt) {
    parts.along += (parts.speed * dt) / 0.7;
    parts.cars.forEach((car, i) => {
      const turn = parts.along - i * TRACK.spacing * 1.25;
      car.position.set(Math.cos(turn) * TRACK.radiusX, 0.08, Math.sin(turn) * TRACK.radiusZ);
      car.rotation.y = Math.atan2(-Math.sin(turn) * TRACK.radiusX, Math.cos(turn) * TRACK.radiusZ);
    });
  },
};

const BLOCK = 0.27;
const TOWER = [
  [-0.3, 0],
  [0, 0],
  [0.3, 0],
  [-0.15, 1],
  [0.15, 1],
  [0, 2],
];

const buildingBlocks = {
  key: 'blocks',
  name: 'Giant building blocks',
  price: 35,
  rooms: ['play'],
  width: 1.2,
  depth: 0.7,
  likedBy: { dog: 8, cat: 7 },
  colors: ['#e8725a', '#5fa9c8', '#f6c544'],
  button: 'Knock them down',
  build(color) {
    const paints = [color, '#f6c544', '#8ec9cf', '#9cc47f', '#c9b6e8', '#e98f9f'];
    const blocks = TOWER.map(([x, level], i) => {
      const face = matte('#fffaf0');
      const block = group(
        roundedBox(BLOCK, BLOCK, BLOCK, 0.035, matte(paints[i]), 0, 0, 0),
        i % 2 ? sphere(0.07, face, 0, 0, BLOCK / 2, 1, 1, 0.12, 16) : extrude(starShape(0.085), 0.008, face),
      );
      if (!(i % 2)) block.children[1].position.z = BLOCK / 2;
      block.position.set(x, BLOCK / 2 + level * (BLOCK + 0.005), 0);
      block.rotation.y = Math.sin(i * 2) * 0.12;
      return block;
    });
    const model = group(...blocks);
    model.userData.blocks = blocks;
    return model;
  },
  *use(pet, item) {
    const { blocks } = item.o.userData;
    const home = blocks.map((block) => block.position.clone());
    const landing = blocks.map((_, i) => [randomBetween(0.75, -0.75), randomBetween(0.1, -0.45), i]);
    yield* walkToFront(pet, item, 'judging a tower', { gap: 0.36 });
    holdPose(pet, 'crouch', pet.yaw, pointOn(item, 0, 0.6, 0));
    pet.wiggleTimer = 0.8;
    yield seconds(1);
    yield* tapWithPaw(pet, item);
    try {
      yield* animateOver(0.7, (progress) =>
        blocks.forEach((block, i) => {
          block.position.x = lerp(home[i].x, landing[i][0], progress);
          block.position.z = lerp(0, landing[i][1], progress);
          block.position.y = Math.max(
            BLOCK / 2,
            home[i].y + Math.sin(progress * Math.PI) * 0.2 - progress * home[i].y,
          );
          block.rotation.z = progress * HALF_PI * ((i % 3) - 1);
        }),
      );
      for (const pitch of [300, 240, 280]) {
        sound.tone(pitch, pitch * 0.6, 0.07, 'square', 0.1);
        yield seconds(0.12);
      }
      emitParticles('star', pointOn(item, 0, 0.5, 0.2), 5);
      holdPose(pet, 'sit', angleToCamera(pet));
      tell(
        pet,
        pick([
          `Timberrr! ${pet.data.name} would like it built again, please.`,
          `Architecture review by ${pet.data.name}: no.`,
        ]),
      );
      yield* enjoy(pet, 12);
      yield seconds(2);
    } finally {
      blocks.forEach((block, i) => {
        block.position.copy(home[i]);
        block.rotation.z = 0;
      });
    }
  },
};

const CASTLE = { floor: 0.24, bounces: 8 };

const bouncyCastle = {
  key: 'castle',
  name: 'Bouncy castle',
  price: 130,
  rooms: ['play'],
  width: 2.3,
  depth: 2,
  likedBy: { dog: 9, cat: 5 },
  colors: ['#8ec9cf', '#f3a9bd', '#f6c86a'],
  button: 'Bounce about',
  build(color) {
    const air = fabric(color);
    const trim = fabric('#fff6e6');
    const floor = roundedBox(2.1, 0.24, 1.8, 0.11, air, 0, 0.12, 0);
    const model = group(floor);
    for (let i = 0; i < 5; i++) model.add(roundedBox(0.36, 0.05, 1.6, 0.025, trim, -0.8 + i * 0.4, 0.225, 0));
    model.add(
      roundedBox(1.7, 0.6, 0.26, 0.12, air, 0, 0.5, -0.82),
      roundedBox(0.24, 0.42, 1.4, 0.11, air, -0.98, 0.4, -0.1),
      roundedBox(0.24, 0.42, 1.4, 0.11, air, 0.98, 0.4, -0.1),
    );
    for (const x of [-0.95, 0.95])
      for (const [z, height] of [
        [-0.82, 1.15],
        [0.72, 0.8],
      ])
        model.add(
          cylinder(0.19, 0.2, height, trim, x, height / 2, z, 20),
          coneModel(0.25, 0.36, air, x, height + 0.17, z, 20),
          sphere(0.045, matte('#f6c544'), x, height + 0.37, z),
        );
    model.userData.floor = floor;
    return model;
  },
  *use(pet, item) {
    const { floor } = item.o.userData;
    yield* climbOn(pet, item, 0, 0.1, CASTLE.floor);
    setStatus(pet, 'bouncing');
    try {
      for (let bounce = 0; bounce < CASTLE.bounces; bounce++) {
        floor.scale.y = 0.72;
        sound.tone(150 + (bounce % 4) * 30, 290, 0.14, 'triangle', 0.12);
        holdPose(pet, bounce % 3 === 1 ? 'bow' : 'stand', angleToCamera(pet) + randomBetween(1.2, -1.2));
        pet.hop(randomBetween(0.6, 0.35));
        if (bounce === 5) pet.spinT = 1;
        yield seconds(0.14);
        floor.scale.y = 1;
        yield () => pet.jumpTime >= 1;
      }
    } finally {
      floor.scale.y = 1;
    }
    holdPose(pet, 'sploot', angleToCamera(pet));
    tell(pet, `Boing! ${pet.data.name} rules this castle now.`);
    yield* enjoy(pet, 15, 'star');
    yield* leave(pet);
  },
};

const sparkleTree = {
  key: 'sparkletree',
  name: 'Sparkle tree',
  price: 65,
  rooms: ['living', 'bedroom', 'cafe'],
  width: 1.2,
  depth: 1.2,
  likedBy: { dog: 5, cat: 9 },
  colors: ['#5f9e6b', '#fff6ee', '#f3a9bd', '#8fb7c9'],
  button: ['Sniff the branches', 'Bat an ornament'],
  build(color) {
    const model = group(
      cylinder(0.09, 0.11, 0.3, wood('#8a6242'), 0, 0.15, 0, 12),
      cylinder(0.26, 0.21, 0.2, fabric('#e8725a'), 0, 0.1, 0, 22),
      ...[0, 1, 2].map((tier) =>
        coneModel(0.6 - tier * 0.14, 0.72, fabric(color), 0, 0.6 + tier * 0.4, 0, 26),
      ),
    );
    const star = extrude(starShape(0.12), 0.03, new THREE.MeshBasicMaterial({ color: '#ffd96b' }));
    star.position.set(0, 1.86, 0);
    const ornaments = [];
    const lights = [];
    for (let i = 0; i < 26; i++) {
      const height = i / 26;
      const turn = i * 2.4;
      const reach = lerp(0.54, 0.12, height);
      const isLight = i % 2;
      const bauble = sphere(
        isLight ? 0.022 : 0.046,
        isLight
          ? new THREE.MeshBasicMaterial({ color: ['#ffe9a8', '#ffb59a', '#a8ecf2'][i % 3] })
          : glossy(['#e8725a', '#f6c544', '#5fa9c8', '#c9b6e8'][((i / 2) % 4) | 0], 0.2),
        Math.cos(turn) * reach,
        0.4 + height * 1.25,
        Math.sin(turn) * reach,
      );
      model.add(bauble);
      (isLight ? lights : ornaments).push(bauble);
    }
    model.add(star);
    Object.assign(model.userData, { star, ornaments, lights });
    return model;
  },
  *use(pet, item) {
    const { ornaments } = item.o.userData;
    const bauble = ornaments.find((ornament) => ornament.position.z > 0.2) ?? ornaments[0];
    yield* walkToFront(pet, item, 'admiring the shiny things', { gap: 0.3 });
    holdPose(pet, 'reach', pet.yaw, pointOn(item, 0, 0.8, 0.4));
    yield seconds(1.4);
    const start = bauble.position.clone();
    try {
      for (let bat = 0; bat < 3; bat++) {
        yield* tapWithPaw(pet, item);
        sound.tone(1300 + bat * 160, 1500, 0.12, 'sine', 0.09);
        yield* animateOver(0.6, (progress) => {
          bauble.position.x = start.x + Math.sin(progress * TAU * 1.5) * 0.09 * (1 - progress);
        });
      }
      emitParticles('star', pointOn(item, 0, 1.2, 0.3), 5);
      tell(
        pet,
        pet.model.cat
          ? `${pet.data.name} has decided the tree stays up. For now.`
          : `${pet.data.name} is only looking. Mostly with the nose.`,
      );
      holdPose(pet, 'sit', angleToCamera(pet));
      yield* enjoy(pet, 10, 'star');
    } finally {
      bauble.position.copy(start);
    }
  },
  animate({ star, lights }, dt, now) {
    star.rotation.y += dt * 0.7;
    lights.forEach((light, i) => light.scale.setScalar(1 + 0.35 * Math.sin(now * 2.4 + i * 1.7)));
  },
};

const birdFeeder = {
  key: 'feeder',
  name: 'Indoor bird feeder',
  price: 40,
  rooms: ['sun', 'living'],
  width: 0.7,
  depth: 0.7,
  likedBy: { dog: 5, cat: 10 },
  colors: ['#e8725a', '#5fa9c8', '#7fae6a'],
  button: ['Say hello to the birds', 'Chatter at the birds'],
  build(color) {
    const birds = [0, 1].map((side) => {
      const bird = birdModel();
      bird.scale.multiplyScalar(0.95);
      bird.position.set(side ? 0.2 : -0.2, 1.12, 0.12);
      bird.rotation.y = side ? -0.7 : 0.7;
      return bird;
    });
    const model = group(
      cylinder(0.035, 0.045, 1.1, wood('#a8683b'), 0, 0.55, 0, 12),
      cylinder(0.24, 0.28, 0.05, wood('#a8683b'), 0, 0.025, 0, 22),
      roundedBox(0.62, 0.04, 0.44, 0.02, wood('#c98d58'), 0, 1.1, 0),
      roundedBox(0.28, 0.26, 0.22, 0.02, matte('#fff3da'), 0, 1.25, -0.03),
      coneModel(0.36, 0.24, matte(color), 0, 1.5, -0.03, 4),
      ...birds,
    );
    for (let i = 0; i < 12; i++)
      model.add(sphere(0.014, matte('#d9a441'), (i % 6) * 0.08 - 0.2, 1.125, 0.13 + (i % 2) * 0.05));
    model.userData.birds = birds;
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'bird watching', { gap: 0.55 });
    holdPose(pet, pet.model.cat ? 'crouch' : 'sit', pet.yaw, pointOn(item, 0, 1.2, 0));
    yield seconds(2);
    if (pet.model.cat) chatter(pet);
    else pet.headTiltTimer = 1.2;
    for (const pitch of [2400, 2900, 2600]) {
      sound.tone(pitch, pitch * 1.15, 0.07, 'sine', 0.05);
      yield seconds(0.4);
    }
    holdPose(pet, 'reach', pet.yaw, pointOn(item, 0, 1.2, 0));
    yield seconds(1.6);
    tell(
      pet,
      pick([
        `One of the birds sang ${pet.data.name} a song.`,
        `${pet.data.name} is getting better at whispering.`,
      ]),
    );
    yield* enjoy(pet, 11, 'note');
  },
  animate({ birds }, dt, now) {
    birds.forEach((bird, i) => {
      bird.rotation.x = Math.max(0, Math.sin(now * 2.2 + i * 2.1)) * 0.5;
      bird.position.y = 1.12 + Math.max(0, Math.sin(now * 1.1 + i * 3) - 0.9) * 0.6;
    });
  },
};

export const PLAYFUL_FURNITURE = [toyRailway, buildingBlocks, bouncyCastle, sparkleTree, birdFeeder];
