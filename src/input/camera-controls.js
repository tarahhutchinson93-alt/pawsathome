/**
 * Camera drag to look around, up and down; pinch, scroll or +/- to zoom; the camera button switches view
 */
import { sound } from '../audio/sound-effects.js';
import { extensible } from '../core/extensible.js';
import { clamp } from '../core/helpers.js';
import { PREFERS_REDUCED_MOTION } from '../engine/renderer.js';
import { say } from '../game/session.js';
import { zoomMax } from './overview.js';
import { lookalike } from '../state/lookalike.js';
import { pointer } from '../state/pointer.js';
import { session } from '../state/session.js';
import { view } from '../state/view.js';
import { setMenu } from '../ui/toolbar.js';

export const maxZoom = () => zoomMax();
export const activePointers = new Map();
export let pinch = null;
export const maxOrbit = () => (session.place === 'yard' ? 1.35 : 0.95);

export const cameraShift = {
  a: 0,
  e: 0.25,
  r: 5,
  x: 0,
  y: 0.5,
  z: 0.5,
  on: 0,
};

export const lookBy = extensible(function (dx, dy) {
  const k = 2.6 / Math.min(view.width, 900);
  view.orbit = clamp(view.orbit - dx * k, -maxOrbit(), maxOrbit());
  view.tilt = clamp(view.tilt + dy * k * 0.8, -0.2, 0.75);
  view.orbitVelocity = -dx * k * 30;
  view.tiltVelocity = dy * k * 24;
});

export function pinchDown(e) {
  activePointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (
    activePointers.size === 2 &&
    (session.mode === 'play' || session.mode === 'adopt' || session.mode === 'closet') &&
    !session.openGame &&
    !lookalike.brush
  ) {
    const [a, b] = [...activePointers.values()];
    pinch = {
      d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
      z: view.zoom,
      x: (a[0] + b[0]) / 2,
      y: (a[1] + b[1]) / 2,
    };
    pointer.isDown = false;
    pointer.draggedPet = null;
    pointer.movedDistance = 9;
    pointer.strokeSpeed = 0;
    return true;
  }
  return !!pinch;
}

export function pinchMove(e) {
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, [e.clientX, e.clientY]);
  }
  if (!pinch) {
    return false;
  }
  if (activePointers.size >= 2) {
    const [a, b] = [...activePointers.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const x = (a[0] + b[0]) / 2;
    const y = (a[1] + b[1]) / 2;
    view.zoom = clamp((pinch.z * pinch.d) / d, 0.42, maxZoom());
    lookBy(x - pinch.x, y - pinch.y);
    view.orbitVelocity = view.tiltVelocity = 0;
    pinch.x = x;
    pinch.y = y;
  }
  return true;
}

export function pinchUp(e) {
  activePointers.delete(e.pointerId);
  if (pinch) {
    if (activePointers.size === 0) {
      pinch = null;
    }
    return true;
  }
  return false;
}

export function updateCameraDrift(dt) {
  if (!pointer.isDown && !pinch && !PREFERS_REDUCED_MOTION) {
    view.orbit = clamp(view.orbit + view.orbitVelocity * dt, -maxOrbit(), maxOrbit());
    view.tilt = clamp(view.tilt + view.tiltVelocity * dt, -0.2, 0.75);
  }
  const k = Math.exp(-dt * 6);
  if (!pointer.isDown) {
    view.orbitVelocity *= k;
    view.tiltVelocity *= k;
  }
}

export function toggleOverview() {
  session.isMovingBowls = false;
  const w = view.zoom > maxZoom() * 0.7;
  view.mode = w ? 0 : 2;
  view.zoom = w ? 1 : maxZoom();
  view.orbit = 0;
  view.tilt = w ? 0 : 0.12;
  view.orbitVelocity = view.tiltVelocity = 0;
  sound.pop();
  if (!w && !session.gameButtons) {
    setMenu('pet');
  }
  say(
    w
      ? 'Back to ' +
          (session.selectedPet ? session.selectedPet.data.name : 'your pet') +
          '. Pinch or scroll to zoom.'
      : 'Drag to look along, and tap a name to use it.',
  );
}
