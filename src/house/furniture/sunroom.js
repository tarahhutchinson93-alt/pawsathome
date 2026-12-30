/** Catnip planter, paddling pool, butterfly garden. */
import { sound } from '../../audio/sound-effects.js';
import { randomBetween } from '../../core/helpers.js';
import { TAU, chance, seconds } from '../../core/units.js';
import { butterflyModel } from '../../creatures/small-wildlife.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { wood } from '../../engine/surface-materials.js';
import { changeNeed } from '../../game/session.js';
import { enjoy, leave, pointOn, tell, walkToFront } from './furniture-kit.js';
import { wetShake } from '../../outings/destinations.js';
import { climbOn, setStatus } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { glossy } from '../../wardrobe/party-items.js';

const catnipPlanter = {
  key: 'catnip',
  name: 'Catnip planter',
  price: 25,
  rooms: ['sun', 'kitchen'],
  width: 1.05,
  depth: 0.55,
  likedBy: { dog: 3, cat: 10 },
  colors: ['#c98d58', '#e8725a', '#8fb7c9'],
  button: ['Smell the herbs', 'Roll in catnip'],
  build(color) {
    const leaf = matte('#7fb56a');
    const model = group(
      roundedBox(1, 0.3, 0.48, 0.04, wood(color), 0, 0.16, 0),
      roundedBox(0.9, 0.04, 0.38, 0.015, matte('#6b4a34'), 0, 0.31, 0),
    );
    for (let i = 0; i < 22; i++) {
      const x = -0.4 + (i % 8) * 0.115;
      const z = -0.11 + (i % 3) * 0.11;
      const height = 0.14 + ((i * 7) % 5) * 0.03;
      const stem = cylinder(0.006, 0.01, height, leaf, x, 0.32 + height / 2, z, 5);
      stem.rotation.z = Math.sin(i * 3) * 0.25;
      model.add(stem, sphere(0.034, leaf, x, 0.34 + height, z, 1.1, 0.7, 1, 7));
      if (i % 4 === 0) model.add(sphere(0.016, matte('#c9b6f0'), x, 0.39 + height, z, 1, 1.6, 1, 6));
    }
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'smelling the herbs', { gap: 0.3 });
    holdPose(pet, 'sniff', pet.yaw, pointOn(item, 0, 0.45, 0.1));
    yield seconds(1.3);
    if (!pet.model.cat) {
      pet.shake2 = 0.4;
      pet.open(0.3);
      sound.tone(700, 300, 0.12, 'sawtooth', 0.06);
      tell(pet, `Achoo! ${pet.data.name} doesn’t see what cats see in it.`);
      yield* enjoy(pet, 5);
      return;
    }
    setStatus(pet, 'having the best day');
    holdPose(pet, 'lie', pet.yaw + 0.8);
    for (const side of [1.4, 2.7, 1.4]) {
      pet.sideRollAngle = side;
      pet.wriggleUntil = Infinity;
      emitParticles('leaf', pet.headPos(), 2, { z: 0.08 });
      sound.purr();
      yield seconds(1.8);
    }
    pet.wriggleUntil = 0;
    pet.sideRollAngle = 0;
    tell(pet, `${pet.data.name} is on another planet and will be back shortly.`);
    yield* enjoy(pet, 16);
  },
};

const paddlingPool = {
  key: 'pool',
  name: 'Paddling pool',
  price: 60,
  rooms: ['sun', 'play'],
  width: 1.9,
  depth: 1.9,
  likedBy: { dog: 9, cat: 1 },
  colors: ['#58b0c4', '#f3a9bd', '#f2b84b'],
  button: ['Splash about', 'Touch the water'],
  build(color) {
    const water = glossy('#8fd6f0', 0.1);
    water.transparent = true;
    water.opacity = 0.8;
    const model = group(cylinder(0.82, 0.82, 0.03, water, 0, 0.17, 0, 36));
    for (const [y, shade] of [
      [0.08, color],
      [0.22, '#fff6e6'],
    ]) {
      const ring = torus(0.84, 0.09, matte(shade), 0, y, 0);
      ring.rotation.x = Math.PI / 2;
      model.add(ring);
    }
    const duck = group(
      sphere(0.07, matte('#f6c544'), 0, 0.03, 0, 1, 0.8, 1.2, 14),
      sphere(0.045, matte('#f6c544'), 0, 0.1, 0.05, 1, 1, 1, 12),
      sphere(0.018, matte('#f0883c'), 0, 0.09, 0.1, 1.2, 0.5, 1, 8),
    );
    duck.position.set(0.45, 0.17, -0.3);
    model.add(duck);
    model.userData.duck = duck;
    return model;
  },
  *use(pet, item) {
    if (pet.model.cat) {
      yield* walkToFront(pet, item, 'suspicious of the water', { gap: 0.28 });
      for (let i = 0; i < 2; i++) {
        holdPose(pet, 'five', pet.yaw, pointOn(item, 0, 0.2, 0.7));
        yield seconds(0.5);
        emitParticles('drop', pointOn(item, 0, 0.25, 0.75), 3, { z: 0.07, g: 4 });
        holdPose(pet, 'sit', pet.yaw);
        pet.shake2 = 0.3;
        yield seconds(0.7);
      }
      tell(pet, `Wet. As expected. ${pet.data.name} is done here.`);
      yield* enjoy(pet, 4);
      return;
    }
    yield* climbOn(pet, item, 0, 0, 0.05);
    setStatus(pet, 'splashing about');
    for (let splash = 0; splash < 8; splash++) {
      holdPose(pet, splash % 2 ? 'bow' : 'dig', item.o.rotation.y + splash * 0.8);
      sound.splash();
      emitParticles('drop', pet.headPos(), 6, { z: 0.1, g: 4, vy: 2 });
      if (chance(0.4)) pet.hop(0.14);
      yield seconds(0.6);
    }
    changeNeed(pet, 'clean', 6);
    tell(pet, `Half the pool is on the floor now. ${pet.data.name} calls that a success.`);
    yield* enjoy(pet, 14);
    yield* leave(pet);
    wetShake(pet);
    yield seconds(1);
  },
  animate({ duck }, dt, now) {
    duck.position.y = 0.17 + Math.sin(now * 1.7) * 0.012;
    duck.rotation.y += dt * 0.25;
  },
};

const BUTTERFLY_COUNT = 4;

const butterflyGarden = {
  key: 'butterflies',
  name: 'Butterfly garden',
  price: 65,
  rooms: ['sun'],
  width: 1.25,
  depth: 0.75,
  likedBy: { dog: 5, cat: 8 },
  colors: ['#e59a7c', '#b5d3c0', '#fff1dc'],
  button: 'Watch the butterflies',
  build(color) {
    const model = group(
      roundedBox(1.2, 0.24, 0.62, 0.06, matte(color), 0, 0.13, 0),
      roundedBox(1.08, 0.05, 0.5, 0.02, matte('#6b4a34'), 0, 0.25, 0),
    );
    const petals = ['#f3a9bd', '#f6c544', '#ffffff', '#c9b6f0', '#e8725a'];
    for (let i = 0; i < 11; i++) {
      const x = -0.48 + i * 0.096;
      const z = Math.sin(i * 2.3) * 0.15;
      const height = 0.22 + ((i * 5) % 4) * 0.06;
      model.add(cylinder(0.008, 0.01, height, matte('#6fa85a'), x, 0.27 + height / 2, z, 5));
      for (let petal = 0; petal < 5; petal++) {
        const turn = (petal / 5) * TAU;
        const reach = 0.035;
        model.add(
          sphere(
            0.026,
            matte(petals[i % 5]),
            x + Math.cos(turn) * reach,
            0.28 + height,
            z + Math.sin(turn) * reach,
            1,
            0.45,
            1,
            7,
          ),
        );
      }
      model.add(sphere(0.02, matte('#d9a23c'), x, 0.29 + height, z, 1, 0.8, 1, 7));
    }
    model.userData.butterflies = Array.from({ length: BUTTERFLY_COUNT }, (_, i) => {
      const butterfly = butterflyModel(i);
      butterfly.userData.phase = i * 1.9;
      model.add(butterfly);
      return butterfly;
    });
    return model;
  },
  *use(pet, item) {
    const [first] = item.o.userData.butterflies;
    yield* walkToFront(pet, item, 'watching the butterflies', { gap: 0.5 });
    for (let look = 0; look < 5; look++) {
      holdPose(
        pet,
        pet.model.cat ? 'crouch' : 'sit',
        pet.yaw,
        first.getWorldPosition(pointOn(item, 0, 0, 0)),
      );
      pet.wiggleTimer = 0.5;
      yield seconds(randomBetween(1.3, 0.8));
      if (look === 2) {
        pet.hop(pet.model.cat ? 0.4 : 0.2);
        yield seconds(0.5);
      }
    }
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `One landed on ${pet.data.name}’s nose. Nobody breathed.`);
    yield* enjoy(pet, 11);
  },
  animate({ butterflies }, dt, now) {
    for (const butterfly of butterflies) {
      const time = now * 0.6 + butterfly.userData.phase;
      const next = [Math.sin(time * 1.3) * 0.5, 0.75 + Math.sin(time * 2.1) * 0.18, Math.cos(time) * 0.3];
      butterfly.rotation.y = Math.atan2(next[0] - butterfly.position.x, next[2] - butterfly.position.z);
      butterfly.position.set(...next);
      (butterfly.userData.wings ?? []).forEach((wing, side) => {
        wing.rotation.z = Math.sin(now * 14 + butterfly.userData.phase) * 0.8 * (side % 2 ? -1 : 1);
      });
    }
  },
};

export const SUNROOM_FURNITURE = [catnipPlanter, paddlingPool, butterflyGarden];
