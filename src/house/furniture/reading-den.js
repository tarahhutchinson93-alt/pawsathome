/** Globe, writing desk, telescope. */
import { sound } from '../../audio/sound-effects.js';
import { pick, randomBetween } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { wood } from '../../engine/surface-materials.js';
import { enjoy, leave, pointOn, tapWithPaw, tell, tiltHead, walkToFront } from './furniture-kit.js';
import { climbOn, setStatus } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { glossy } from '../../wardrobe/party-items.js';

/** Turning speed in radians per second, and how quickly it slows down. */
const GLOBE = { push: 9, friction: 0.9 };
const KEY_PRESSES = 9;
const KEY_TRAVEL = 0.012;
const TELESCOPE_SWEEP = 0.35;

const DESTINATIONS = [
  'the squirrel islands',
  'Sausage Bay',
  'Mount Nap',
  'the Great Sofa Desert',
  'Tuna Harbor',
  'Lake Biscuit',
];

const globe = {
  key: 'globe',
  name: 'Spinning globe',
  price: 30,
  rooms: ['den', 'bedroom'],
  width: 0.7,
  depth: 0.7,
  likedBy: { dog: 4, cat: 7 },
  colors: ['#5fa9c8', '#7fb8a4', '#d9b27a'],
  button: 'Spin it',
  build(color) {
    const land = matte('#9cc47f');
    const ball = group(sphere(0.25, glossy(color), 0, 0, 0, 1, 1, 1, 26));
    for (let i = 0; i < 9; i++) {
      const turn = i * 2.4;
      const tilt = Math.sin(i * 1.7) * 0.9;
      const patch = sphere(0.09, land, 0, 0, 0, 1.25, 0.9, 0.3, 10);
      patch.position.set(
        Math.cos(turn) * Math.cos(tilt) * 0.225,
        Math.sin(tilt) * 0.225,
        Math.sin(turn) * Math.cos(tilt) * 0.225,
      );
      patch.lookAt(0, 0, 0);
      ball.add(patch);
    }
    ball.position.y = 0.72;
    const arm = torus(0.29, 0.016, matte('#d9a23c'), 0, 0.72, 0);
    const model = group(
      cylinder(0.045, 0.06, 0.4, wood('#8a5f3c'), 0, 0.24, 0, 14),
      cylinder(0.24, 0.27, 0.06, wood('#8a5f3c'), 0, 0.03, 0, 22),
      arm,
      ball,
    );
    Object.assign(model.userData, { ball, spin: 0 });
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'planning a trip', { gap: 0.36 });
    for (let turn = 0; turn < 3; turn++) {
      yield* tapWithPaw(pet, item);
      item.o.userData.spin = GLOBE.push;
      sound.tone(320, 620, 0.25, 'sine', 0.08);
      holdPose(pet, 'sit', pet.yaw, pointOn(item, 0, 0.72, 0));
      tiltHead(pet, 0.9, turn % 2 ? 0.3 : -0.3);
      yield seconds(1.2);
    }
    yield* tapWithPaw(pet, item);
    item.o.userData.spin = 0;
    tell(pet, `${pet.data.name} stopped it at ${pick(DESTINATIONS)}. Pack the snacks.`);
    yield* enjoy(pet, 9, 'star');
  },
  animate(parts, dt) {
    parts.ball.rotation.y += parts.spin * dt;
    parts.spin *= Math.exp(-dt * GLOBE.friction);
  },
};

const DESK_TOP = 0.7;
const LETTERS = [
  'jjjjjjkl;;;;;;',
  'hhhhnnnm,.',
  'ppppppppp0',
  'dear hooman, mrrrp',
  'ffffffish',
  'zzzzxxxc v',
];

const writingDesk = {
  key: 'desk',
  name: 'Writing desk',
  price: 60,
  rooms: ['den', 'bedroom'],
  width: 1.6,
  depth: 0.8,
  likedBy: { dog: 3, cat: 9 },
  colors: ['#a56f43', '#fff1dc', '#5b4536'],
  button: ['Leave a paw print', 'Help with the typing'],
  build(color) {
    const body = wood(color);
    const keys = [];
    const model = group(
      roundedBox(1.55, 0.07, 0.76, 0.025, body, 0, 0.66, 0),
      roundedBox(0.4, 0.5, 0.62, 0.03, body, 0.54, 0.4, 0),
      roundedBox(0.42, 0.13, 0.3, 0.04, matte('#5fa58c'), -0.12, 0.76, 0),
      roundedBox(0.34, 0.24, 0.015, 0.005, matte('#ffffff'), -0.12, 0.92, -0.12),
      cylinder(0.05, 0.07, 0.05, matte('#d9a23c'), 0.6, 0.72, -0.18, 14),
      cylinder(0.012, 0.012, 0.32, matte('#d9a23c'), 0.6, 0.88, -0.18, 8),
      cylinder(0.06, 0.12, 0.12, matte('#5fa58c'), 0.55, 1.05, -0.14, 18),
    );
    for (const x of [-0.7, -0.35])
      for (const z of [-0.3, 0.3]) model.add(cylinder(0.03, 0.024, 0.64, body, x, 0.32, z, 8));
    for (let i = 0; i < 12; i++) {
      const key = cylinder(
        0.018,
        0.018,
        0.02,
        matte('#fff6e6'),
        -0.26 + (i % 6) * 0.056,
        0.83,
        0.05 + Math.floor(i / 6) * 0.06,
        8,
      );
      keys.push(key);
      model.add(key);
    }
    for (const y of [0.28, 0.5]) model.add(sphere(0.025, matte('#d9a23c'), 0.54, y, 0.32, 1, 1, 0.8, 8));
    model.userData.keys = keys;
    return model;
  },
  *use(pet, item) {
    const { keys } = item.o.userData;
    if (pet.model.cat) yield* climbOn(pet, item, -0.12, 0.22, DESK_TOP);
    else yield* walkToFront(pet, item, 'writing a letter', { side: -0.12, gap: 0.3 });
    setStatus(pet, 'writing a letter');
    for (let press = 0; press < KEY_PRESSES; press++) {
      const key = pick(keys);
      holdPose(
        pet,
        press % 2 ? 'five' : pet.model.cat ? 'sit' : 'reach',
        pet.yaw,
        pointOn(item, -0.12, 0.85, 0),
      );
      key.position.y -= KEY_TRAVEL;
      sound.tone(randomBetween(1500, 1100), 700, 0.03, 'square', 0.05);
      yield seconds(0.3);
      key.position.y += KEY_TRAVEL;
    }
    if (pet.model.cat) holdPose(pet, 'loaf', angleToCamera(pet));
    else holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `${pet.data.name} wrote: “${pick(LETTERS)}”`);
    yield* enjoy(pet, 10);
    yield seconds(2);
    if (pet.model.cat) yield* leave(pet);
  },
};

const SIGHTINGS = [
  'a moon that looks a lot like cheese',
  'a comet with a very waggy tail',
  'the neighbor’s cat, who was looking back',
  'one bird, eleven gardens away',
  'the constellation of the Big Biscuit',
];

const telescope = {
  key: 'telescope',
  name: 'Brass telescope',
  price: 70,
  rooms: ['den', 'sun'],
  width: 0.9,
  depth: 0.9,
  likedBy: { dog: 4, cat: 6 },
  colors: ['#d9a23c', '#7a5138', '#5f8fd0'],
  button: 'Look through it',
  build(color) {
    const brass = glossy('#d9a23c', 0.25);
    const tube = group(
      cylinder(0.085, 0.07, 0.62, glossy(color, 0.3), 0, 0, 0, 22),
      cylinder(0.095, 0.095, 0.05, brass, 0, 0.32, 0, 22),
      cylinder(0.05, 0.06, 0.16, brass, 0, -0.37, 0, 16),
    );
    tube.position.y = 0.88;
    tube.rotation.x = -0.95;
    const model = group(tube, sphere(0.05, brass, 0, 0.84, 0));
    for (let i = 0; i < 3; i++) {
      const turn = (i / 3) * Math.PI * 2;
      const leg = cylinder(
        0.02,
        0.025,
        0.88,
        wood('#8a5f3c'),
        Math.sin(turn) * 0.17,
        0.42,
        Math.cos(turn) * 0.17,
        8,
      );
      leg.rotation.set(Math.cos(turn) * -0.4, 0, Math.sin(turn) * 0.4);
      model.add(leg);
    }
    model.userData.tube = tube;
    return model;
  },
  *use(pet, item) {
    const { tube } = item.o.userData;
    yield* walkToFront(pet, item, 'looking through the telescope', { gap: 0.3 });
    holdPose(pet, 'reach', pet.yaw, pointOn(item, 0, 0.65, 0.25));
    for (let sweep = 0; sweep < 4; sweep++) {
      tube.rotation.y = Math.sin(sweep * HALF_PI) * TELESCOPE_SWEEP;
      tiltHead(pet, 0.6, 0.25);
      yield seconds(0.8);
    }
    tube.rotation.y = 0;
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `${pet.data.name} spotted ${pick(SIGHTINGS)}.`);
    yield* enjoy(pet, 10, 'star');
  },
};

export const READING_DEN_FURNITURE = [globe, writingDesk, telescope];
