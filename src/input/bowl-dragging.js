/**
 * Pick up a bowl and put it down somewhere else. A tap still opens the food menu or pours water.
 */
import { sound } from '../audio/sound-effects.js';
import { BOWLS } from '../config/bowls.js';
import { pets, say } from '../game/session.js';
import {
  BOWL_KINDS,
  bowlPosition,
  bowlProblem,
  hideBowlMarker,
  rememberBowl,
  showBowlMarker,
} from '../house/bowls.js';
import { groundPoint } from './pointer-input.js';
import { pickBowl, pickItemAt } from './tap-targets.js';
import { session } from '../state/session.js';

let held = null;

const isAnyoneEating = () => pets.some((pet) => pet.activity === 'eat');

function canMoveBowls() {
  if (session.mode === 'decor') return true;
  return (
    session.mode === 'play' &&
    session.tool === 'pet' &&
    !session.gameButtons &&
    !session.openGame &&
    !session.isPartyOn
  );
}

/** From far away bowls are small, so touching close to one is enough. */
function bowlNearPoint(ground) {
  const isZoomedOut = session.isMovingBowls || session.mode === 'decor';
  if (!ground || !isZoomedOut) return null;
  const distanceTo = (kind) => Math.hypot(ground.x - bowlPosition(kind).x, ground.z - bowlPosition(kind).z);
  const [kind] = [...BOWL_KINDS].sort((a, b) => distanceTo(a) - distanceTo(b));
  return distanceTo(kind) < BOWLS.touchRadius ? { kind, d: 0 } : null;
}

/** Call on pointer down. Returns true when a bowl is under the pointer. */
export function grabBowl(event) {
  held = null;
  if (!canMoveBowls()) return false;
  const ground = groundPoint();
  const bowl = pickBowl() ?? bowlNearPoint(ground);
  if (!bowl) return false;
  const inFront = pickItemAt();
  if (inFront && inFront.d < bowl.d) return false;
  const { x, z } = bowlPosition(bowl.kind);
  held = {
    kind: bowl.kind,
    startX: event.clientX,
    startY: event.clientY,
    home: [x, z],
    offset: ground ? [ground.x - x, ground.z - z] : [0, 0],
    isMoving: false,
  };
  return true;
}

/** Call on pointer move. Returns true while a bowl is being carried. */
export function carryBowl(event) {
  if (!held) return false;
  if (!held.isMoving) {
    const distance = Math.hypot(event.clientX - held.startX, event.clientY - held.startY);
    if (distance < BOWLS.dragThreshold) return true;
    if (isAnyoneEating()) {
      say('Somebody is eating. Let them finish first.');
      held = null;
      return true;
    }
    held.isMoving = true;
    sound.pop();
  }
  const ground = groundPoint();
  if (ground) {
    const x = ground.x - held.offset[0];
    const z = ground.z - held.offset[1];
    bowlPosition(held.kind).set(x, BOWLS.carryHeight, z);
    showBowlMarker(held.kind, !bowlProblem(held.kind, x, z));
  }
  return true;
}

/** Call when the pointer lifts. Returns true if a bowl was moved, so it was not a tap. */
export function dropBowl() {
  if (!held) return false;
  const { kind, home, isMoving } = held;
  held = null;
  if (!isMoving) return false;
  hideBowlMarker();
  const position = bowlPosition(kind);
  const problem = bowlProblem(kind, position.x, position.z);
  if (problem) {
    position.set(home[0], 0, home[1]);
    say(problem);
    return true;
  }
  position.y = 0;
  rememberBowl(kind);
  sound.pop();
  say(kind === 'food' ? 'The food bowl lives here now.' : 'The water bowl lives here now.');
  return true;
}
