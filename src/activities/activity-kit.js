/** Small steps shared by the zoo and café activities. */
import { sound } from '../audio/sound-effects.js';
import { seconds } from '../core/units.js';
import { updateCamera } from '../engine/camera.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d } from '../engine/renderer.js';
import { fadeScreen } from '../game/scenes.js';
import { changeNeed } from '../game/session.js';
import { freeCell } from '../house/pathfinding.js';
import { petsHere } from '../house/travel.js';
import { angleTowardCamera, hideGameButtons, showGameButtons } from '../outings/beach.js';
import { freeSpot } from '../pets/movement/personal-space.js';
import { isPetFree } from '../pets/social/together.js';
import { holdPose, untilStill, walkTo } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { session } from '../state/session.js';

const ARRIVED_WITHIN = 0.6;
const MAX_WALK_LEGS = 6;
const LEAST_PROGRESS = 0.4;
/** Seconds of standing still, or crawling, before a walk counts as blocked. */
const BLOCKED_AFTER = 1.5;
const RUN_BEYOND = 2.4;

/** Beyond this many meters the picture fades and everybody arrives nearby. */
const TOO_FAR_TO_WATCH = 13;
const ARRIVE_BEFORE = 3.5;

/** Skips the long walk across a big place, and brings along whoever is free. */
function takeShortcut(pet, x, z) {
  const side = pet.pos.x < x ? -1 : 1;
  const travellers = [pet, ...petsHere().filter((other) => other !== pet && isPetFree(other))];
  for (const [i, traveller] of travellers.entries()) {
    if (Math.abs(traveller.pos.x - x) < TOO_FAR_TO_WATCH) continue;
    const [nearX, nearZ] = freeSpot(traveller, x + side * (ARRIVE_BEFORE + i * 0.8), z + 0.6 + (i % 3) * 0.7);
    traveller.pos.set(nearX, 0, nearZ);
    traveller.set('idle', { t: 1 + i * 0.4 });
    traveller.ground();
  }
  fadeScreen();
  updateCamera(0, true);
}

/** Waits for a walk to end, and gives up if the pet stops getting anywhere. */
function* untilStillOrBlocked(pet) {
  const isDone = untilStill(pet);
  let mark = pet.pos.clone();
  let blockedFor = 0;
  while (!isDone() && blockedFor < BLOCKED_AFTER) {
    yield seconds(0);
    blockedFor += clock.frameSeconds;
    if (pet.pos.distanceTo(mark) > LEAST_PROGRESS) {
      mark = pet.pos.clone();
      blockedFor = 0;
    }
  }
}

/** Walks all the way there, however far it is. A single `untilStill` gives up after a while. */
export function* walkAllTheWay(pet, x, z) {
  const [toX, toZ] = freeCell(x, z);
  if (pet === session.selectedPet && Math.abs(pet.pos.x - toX) > TOO_FAR_TO_WATCH)
    takeShortcut(pet, toX, toZ);
  let lastDistance = Infinity;
  for (let leg = 0; leg < MAX_WALK_LEGS; leg++) {
    const distance = Math.hypot(pet.pos.x - toX, pet.pos.z - toZ);
    // near enough, or somebody is in the way
    if (distance < ARRIVED_WITHIN || distance > lastDistance - LEAST_PROGRESS) return;
    lastDistance = distance;
    walkTo(pet, toX, toZ, distance > RUN_BEYOND);
    yield* untilStillOrBlocked(pet);
  }
}

const VIEWING_GAP = { smallest: 0.45, perMeterOfPet: 1.25 };

/** How far to the side a pet should sit so that you can still see what it is looking at. */
export const besideTheView = (pet) =>
  VIEWING_GAP.smallest + pet.model.H * pet.root.scale.x * VIEWING_GAP.perMeterOfPet;

/** Calls `draw(progress)` every frame while progress goes from 0 to 1. */
export function* overTime(duration, draw) {
  for (let time = 0; time < duration; time += clock.frameSeconds) {
    draw(time / duration);
    yield seconds(0);
  }
  draw(1);
}

/** Shows one button for a moment. Returns true if it was tapped in time. */
export function* tapInTime(label, window) {
  let isTapped = false;
  showGameButtons([[label, () => (isTapped = true)]]);
  for (let time = 0; time < window && !isTapped; time += clock.frameSeconds) yield seconds(0);
  hideGameButtons();
  return isTapped;
}

/** A button that must not be tapped yet. Returns true if the player was too quick. */
export const waitPatiently = (label, duration) => tapInTime(label, duration);

/** Ends an activity: the pet sits, faces you and is pleased. */
export function* celebrate(pet, joy) {
  holdPose(pet, 'sit', angleTowardCamera(pet), camera3d.position);
  pet.delight = 0.8;
  changeNeed(pet, 'joy', joy);
  emitParticles('heart', pet.headPos(), 3);
  yield seconds(1.8);
}

/** Up onto something, and back down to where it can stand. */
export function* leapOnto(pet, x, y, z) {
  pet.free = true;
  pet.leap(x, y, z);
  yield () => !pet.leapArc;
}

export function* leapDown(pet, x, z) {
  const [toX, toZ] = freeCell(x, z);
  pet.leap(toX, 0, toZ);
  yield () => !pet.leapArc;
  pet.free = false;
}

/** A few notes, one after another. */
export function playNotes(frequencies, gap = 0.16, volume = 0.1) {
  frequencies.forEach((frequency, i) =>
    sound.tone(frequency, frequency, gap * 1.5, 'triangle', volume, i * gap),
  );
}

export const shuffled = (list) => [...list].sort(() => Math.random() - 0.5);
