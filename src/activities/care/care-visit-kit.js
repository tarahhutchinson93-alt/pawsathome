/** Steps shared by the salon and the clinic. */
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { frameActivity } from '../../input/overview.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { saveGame } from '../../save/game-save.js';
import { holdPose } from '../../scripting/script-runner.js';
import { careRooms } from '../../state/care-rooms.js';
import { clock } from '../../state/clock.js';
import {
  celebrate,
  clearTheView,
  leapDown,
  leapOnto,
  overTime,
  tapInTime,
  walkAllTheWay,
} from '../activity-kit.js';

const CHEER_SECONDS = 3;
/** The camera always looks at a station from the front, so this is the way to face it. */
export const TO_THE_FRONT = 0;
const STEP_BACK = 1.25;
const SETTLE_SECONDS = 0.6;
const TAP_WINDOW = 6;

/** Up onto a tub, table, chair or scale, facing you. `view` is [height, distance, narrow distance]. */
export function* hopUp(pet, station, status, [height, distance, narrow] = [station.top + 0.45, 2.9, 3.9]) {
  frameActivity(pet, () => [station.x, height, station.z, distance, narrow, 0.22, 0]);
  setStatus(pet, status);
  yield* walkAllTheWay(pet, station.x, station.z + STEP_BACK);
  clearTheView(station.x, station.z, 2, [pet]);
  yield* leapOnto(pet, station.x, station.top, station.z);
  holdPose(pet, 'stand', TO_THE_FRONT, null);
  yield seconds(SETTLE_SECONDS);
}

export function* hopDown(pet, station) {
  yield* leapDown(pet, station.x, station.z + STEP_BACK);
}

export function cheer(helper) {
  careRooms.cheersUntil = clock.now + CHEER_SECONDS;
  helper.delight = 1;
  emitParticles('heart', helper.headPos(), 3);
}

/** A place somewhere on the pet’s back or sides, in the world. `u` runs tail to nose. */
export function onPet(pet, u, side, height) {
  const { H, L, Rb } = pet.model;
  const size = pet.root.scale.x;
  const along = (u - 0.5) * L * size;
  const across = side * Rb * size;
  return vec3(
    pet.pos.x + Math.sin(pet.yaw) * along + Math.cos(pet.yaw) * across,
    pet.pos.y + (H + Rb * height) * size,
    pet.pos.z + Math.cos(pet.yaw) * along - Math.sin(pet.yaw) * across,
  );
}

/** Shows a tool while `steps` runs, and always puts it away again. */
export function* holding(tool, steps) {
  scene.add(tool);
  try {
    yield* steps(tool);
  } finally {
    scene.remove(tool);
    tool.traverse((part) => part.geometry?.dispose());
  }
}

/** Taps the same button a few times, with something happening after each. */
export function* tapAlong(label, times, each) {
  for (let i = 0; i < times; i++) {
    yield* tapInTime(label, TAP_WINDOW);
    yield* each(i);
  }
}

/** A tool goes back and forth along the pet’s back. */
export function* stroke(pet, tool, duration, each) {
  yield* overTime(duration, (progress) => {
    const u = 0.5 + Math.sin(progress * Math.PI * 2) * 0.45;
    tool.position.copy(onPet(pet, u, 0.5, 1.5));
    each?.(tool.position);
  });
}

/** Coins, hearts and a happy sit at the end of a visit step. */
export function* finish(pet, kind, joy) {
  const reward = REWARDS[kind];
  earnCoins(reward.coins, kind, reward.cooldownSeconds);
  sound.yay();
  saveGame();
  yield* celebrate(pet, joy);
}
