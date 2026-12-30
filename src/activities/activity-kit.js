/** Small steps shared by the zoo and café activities. */
import { sound } from '../audio/sound-effects.js';
import { seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d } from '../engine/renderer.js';
import { changeNeed } from '../game/session.js';
import { freeCell } from '../house/pathfinding.js';
import { angleTowardCamera, hideGameButtons, showGameButtons } from '../outings/beach.js';
import { holdPose, untilStill, walkTo } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';

const ARRIVED_WITHIN = 0.6;
const MAX_WALK_LEGS = 6;
const RUN_BEYOND = 2.4;

/** Walks all the way there, however far it is. A single `untilStill` gives up after a while. */
export function* walkAllTheWay(pet, x, z) {
  const [toX, toZ] = freeCell(x, z);
  for (let leg = 0; leg < MAX_WALK_LEGS; leg++) {
    const distance = Math.hypot(pet.pos.x - toX, pet.pos.z - toZ);
    if (distance < ARRIVED_WITHIN) return;
    walkTo(pet, toX, toZ, distance > RUN_BEYOND);
    yield untilStill(pet);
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
