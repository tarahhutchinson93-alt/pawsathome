/** Small steps shared by the stops at the ends of each outing. */
import { REWARDS } from '../../config/rewards.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { earnCoins } from '../../game/coins.js';
import { frameActivity } from '../../input/overview.js';
import { STOPS, stopParts } from '../../outings/stops/index.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { celebrate, clearTheView, walkAllTheWay } from '../activity-kit.js';

export const pointAt = (key, x, y, z) => vec3(STOPS[key].at[0] + x, y, STOPS[key].at[1] + z);

/**
 * Points the camera at a stop, makes room and walks the pet to `[x, z]` beside it.
 * `view` is [height to look at, distance, distance on a narrow screen].
 */
export function* visitStop(pet, key, status, [x, z], [height, distance, narrow]) {
  const spot = pointAt(key, x, 0, z);
  const [centerX, centerZ] = STOPS[key].at;
  frameActivity(pet, () => [centerX, height, centerZ, distance, narrow, 0.22, 0]);
  setStatus(pet, status);
  yield* walkAllTheWay(pet, spot.x, spot.z);
  clearTheView(centerX, centerZ, 1.9, [pet]);
  return stopParts[key];
}

/** The pet is carried by something: its legs stay still and it goes where it is put. */
export function carry(pet, pose, yaw) {
  pet.free = true;
  pet.ride = 1;
  holdPose(pet, pose, yaw, null);
}

export function setDown(pet) {
  pet.ride = 0;
  pet.free = false;
}

/** Calls `step(dt)` every frame for as long as it returns true. */
export function* whileTrue(step) {
  while (step(clock.frameSeconds)) yield seconds(0);
}

export function* finishStop(pet, key, bonus = 0) {
  earnCoins(REWARDS.outingStop.coins + bonus, key, REWARDS.outingStop.cooldownSeconds);
  yield* celebrate(pet, 14);
}
