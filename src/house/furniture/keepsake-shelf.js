/** Shows off the paw print and nose print crafts. */
import * as THREE from 'three';
import { pick } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { SHELF_KEY, keptCrafts, stockShelf } from '../../crafts/keepsakes.js';
import { group, roundedBox } from '../../engine/shapes.js';
import { wood } from '../../engine/surface-materials.js';
import { enjoy, pointOn, tell, tiltHead, walkToFront } from './furniture-kit.js';
import { shade } from './shapes-for-furniture.js';
import { holdPose } from '../../scripting/script-runner.js';

const SHELF_HEIGHTS = [0.09, 0.45, 0.95, 1.45, 1.98];

const keepsakeShelf = {
  key: SHELF_KEY,
  name: 'Keepsake shelf',
  price: 20,
  rooms: ['living', 'bedroom', 'play', 'den', 'patio'],
  width: 1.6,
  depth: 0.5,
  likedBy: { dog: 4, cat: 4 },
  colors: ['#c98d58', '#fffaf0', '#7a5238', '#a9c4b4'],
  button: 'Find their own',
  build(color) {
    const frame = wood(color);
    const holder = new THREE.Group();
    const model = group(
      roundedBox(0.07, 2, 0.42, 0.02, frame, -0.76, 1, 0),
      roundedBox(0.07, 2, 0.42, 0.02, frame, 0.76, 1, 0),
      roundedBox(1.5, 1.9, 0.03, 0.01, wood(shade(color, 0.3)), 0, 1.03, -0.18),
      holder,
    );
    for (const y of SHELF_HEIGHTS) model.add(roundedBox(1.56, 0.05, 0.42, 0.018, frame, 0, y, 0));
    stockShelf(holder);
    model.userData.holder = holder;
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'looking at the keepsakes', { gap: 0.4 });
    holdPose(pet, 'sniff', pet.yaw, pointOn(item, 0, 0.8, 0));
    yield seconds(1.5);
    holdPose(pet, 'sit', pet.yaw, pointOn(item, 0, 1, 0));
    tiltHead(pet, 1, 0.3);
    yield seconds(1.3);
    const madeOne = keptCrafts().some((craft) => craft.on && craft.n.includes(pet.data.name));
    tell(
      pet,
      madeOne
        ? pick([
            `${pet.data.name} found the one with that familiar smell. An original!`,
            `${pet.data.name} is quietly proud of that one.`,
          ])
        : `${pet.data.name} thinks there is a space here for a print of their own.`,
    );
    yield* enjoy(pet, madeOne ? 10 : 5);
  },
};

function* admire(pet, item) {
  yield* walkToFront(pet, item, 'admiring the crafts', { gap: 0.4 });
  holdPose(pet, 'sit', pet.yaw, pointOn(item, 0, 0.9, 0));
  tiltHead(pet, 1, 0.35);
  yield seconds(2);
  tell(
    pet,
    pick([
      `${pet.data.name} has an eye for art.`,
      'So many little prints. So many memories.',
      'Look with your eyes, not with your paws.',
    ]),
  );
  yield* enjoy(pet, 6);
}

const LOW_SHELF = { heights: [0.12, 0.56, 1], places: [-0.72, -0.24, 0.24, 0.72] };
const LADDER = {
  steps: [
    [0.32, 0.12],
    [0.78, 0.04],
    [1.24, -0.04],
    [1.7, -0.12],
  ],
  places: [-0.24, 0.24],
};

const lowShelf = {
  key: 'craftshelf',
  name: 'Long craft shelf',
  price: 25,
  rooms: ['living', 'bedroom', 'play', 'den'],
  width: 2.1,
  depth: 0.5,
  likedBy: { dog: 4, cat: 4 },
  colors: ['#fffaf0', '#c98d58', '#e8b9b0', '#a9c4b4', '#8fa9d6'],
  button: 'Admire the crafts',
  craftSpots: [...LOW_SHELF.heights]
    .reverse()
    .slice(0, 2)
    .flatMap((height) => LOW_SHELF.places.map((x) => [x, height + 0.025, 0.02])),
  build(color) {
    const frame = wood(color);
    const model = group(roundedBox(1.98, 0.98, 0.03, 0.01, wood(shade(color, 0.25)), 0, 0.53, -0.19));
    for (const y of LOW_SHELF.heights) model.add(roundedBox(2.06, 0.05, 0.42, 0.016, frame, 0, y, 0));
    for (const x of [-1, 0, 1]) model.add(roundedBox(0.05, 0.92, 0.4, 0.014, frame, x, 0.56, 0));
    for (const x of [-0.9, 0.9]) model.add(roundedBox(0.08, 0.12, 0.34, 0.02, frame, x, 0.05, 0));
    return model;
  },
  use: admire,
};

const ladderShelf = {
  key: 'craftladder',
  name: 'Ladder shelf',
  price: 25,
  rooms: ['living', 'bedroom', 'play', 'den', 'patio'],
  width: 1.05,
  depth: 0.6,
  likedBy: { dog: 4, cat: 4 },
  colors: ['#c98d58', '#fffaf0', '#7a5238', '#f3b8c8', '#8fb7a3'],
  button: 'Admire the crafts',
  craftSpots: LADDER.steps.flatMap(([height, z]) => LADDER.places.map((x) => [x, height + 0.022, z])),
  build(color) {
    const frame = wood(color);
    const model = group();
    for (const x of [-0.49, 0.49]) {
      const rail = roundedBox(0.05, 2.1, 0.07, 0.014, frame, x, 1.02, 0);
      rail.rotation.x = -0.17;
      model.add(rail);
    }
    for (const [y, z] of LADDER.steps) model.add(roundedBox(0.98, 0.04, 0.34, 0.012, frame, 0, y, z));
    return model;
  },
  use: admire,
};

export const KEEPSAKE_FURNITURE = [keepsakeShelf, lowShelf, ladderShelf];
