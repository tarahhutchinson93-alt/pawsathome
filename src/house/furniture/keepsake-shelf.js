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

export const KEEPSAKE_FURNITURE = [keepsakeShelf];
