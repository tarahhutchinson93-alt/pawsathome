/**
 * How two animals really meet
 */
import { randomBetween } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { blocked, freeCell, navGrid, strollBounds } from '../../house/pathfinding.js';
import { nearbyPets } from '../movement/personal-space.js';
import { groomNaturally } from './groom-naturally.js';
import { napTogether } from './nap-together.js';
import { sayHelloNaturally } from './say-hello-naturally.js';
import { shareSnack } from './share-snack.js';
import { sneakAttack } from './sneak-attack.js';
import { bondKey, noseReach } from './together.js';
import { wrestle } from './wrestle.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export const directionTo = (a, b) => {
  const x = b.pos.x - a.pos.x;
  const z = b.pos.z - a.pos.z;
  const d = Math.hypot(x, z) || 1;
  return [x / d, z / d];
};

export const bondPoints = (a, b) => savedGame.bond[bondKey(a, b)] || 0;

export /* two animals need elbow room: step away from bowls and furniture first */
const hasRoomAt = (x, z, r = 0.8) => {
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785;
    const X = x + Math.cos(a) * r;
    const Z = z + Math.sin(a) * r;
    if (
      X < navGrid.b.x0 - 0.3 ||
      X > navGrid.b.x1 + 0.3 ||
      Z < navGrid.b.z0 - 0.3 ||
      (blocked(X, Z) && Z < navGrid.b.z1)
    ) {
      return false;
    }
  }
  return true;
};

export function roomySpot(pet) {
  let best = null;
  let bd = 9;
  const near = strollBounds(pet.pos.x);
  for (let i = 0; i < 60; i++) {
    const x = randomBetween(near.x1, near.x0);
    const z = randomBetween(navGrid.b.z1, navGrid.b.z0);
    const d = Math.hypot(x - pet.pos.x, z - pet.pos.z);
    if (
      d < bd &&
      !blocked(x, z) &&
      hasRoomAt(x, z) &&
      nearbyPets(pet).every(
        (other) => other.script === pet.script || Math.hypot(other.pos.x - x, other.pos.z - z) > 1.1,
      )
    ) {
      bd = d;
      best = [x, z];
    }
  }
  return best;
}

export function* approachPolitely(petA, petB, gap) {
  if (!hasRoomAt(petB.pos.x, petB.pos.z)) {
    const q = roomySpot(petB);
    if (q) {
      walkTo(petB, ...q);
      petA.look = petB.headPos();
      yield untilStill(petB);
    }
  }
  holdPose(
    petB,
    petB.model.cat && ['loaf', 'lie', 'sit'].includes(petB.pose) ? petB.pose : 'stand',
    Math.atan2(petA.pos.x - petB.pos.x, petA.pos.z - petB.pos.z),
    petA.headPos(),
  );
  const r = noseReach(petA) + noseReach(petB) + gap;
  let d0 = directionTo(petB, petA);
  // polite dogs curve in rather than marching straight up
  const curve = [
    petB.pos.x + d0[0] * (r + 0.55) + d0[1] * 0.35,
    petB.pos.z + d0[1] * (r + 0.55) - d0[0] * 0.35,
  ];
  if (Math.hypot(petA.pos.x - petB.pos.x, petA.pos.z - petB.pos.z) > r + 1) {
    walkTo(petA, ...curve, !petA.model.cat && chance(0.5));
    while (petA.activity === 'walk') {
      petB.look = petA.headPos();
      petB.wantYaw = Math.atan2(petA.pos.x - petB.pos.x, petA.pos.z - petB.pos.z);
      yield seconds(0);
    }
    holdPose(petA, 'stand', null, petB.headPos());
    yield petA.model.cat ? 0.7 : 0.25;
  }
  d0 = directionTo(petB, petA);
  const t = freeCell(petB.pos.x + d0[0] * r, petB.pos.z + d0[1] * r);
  petA.nudge(t[0], t[1], 0.5);
  petA.wantYaw = Math.atan2(petB.pos.x - t[0], petB.pos.z - t[1]);
  petB.wantYaw = Math.atan2(t[0] - petB.pos.x, t[1] - petB.pos.z);
  yield seconds(0.6);
  const e = Math.hypot(petA.pos.x - petB.pos.x, petA.pos.z - petB.pos.z);
  if (Math.abs(e - r) > 0.12) {
    const k = directionTo(petA, petB);
    petB.nudge(petA.pos.x + k[0] * r, petA.pos.z + k[1] * r, 0.35);
    yield seconds(0.4);
  }
  petA.look = petB.look = null;
}

export const NATURAL_PAIR_SCENES = {
  hello: sayHelloNaturally,
  groom: groomNaturally,
  nap: napTogether,
  tussle: wrestle,
  ambush: sneakAttack,
  share: shareSnack,
};
