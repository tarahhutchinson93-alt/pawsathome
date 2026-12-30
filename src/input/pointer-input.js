/**
 * Input
 */
import * as THREE from 'three';
import { activityProps, cups } from '../activities/home/base-activities.js';
import { blowBubbles } from '../activities/home/bubbles.js';
import { sound } from '../audio/sound-effects.js';
import { byId, clamp, randomBetween, vec3 } from '../core/helpers.js';
import { camera3d, canvas } from '../engine/renderer.js';
import { pets, pointerNdc, raycaster } from '../game/session.js';
import { ballModels } from '../game/spawning.js';
import { openChallenge } from '../games/brain-teasers.js';
import { decorDown, decorMove, dropItem } from '../house/decorating.js';
import { walkableBounds } from '../house/pathfinding.js';
import { carryBowl, dropBowl, grabBowl } from './bowl-dragging.js';
import { lookBy, maxOrbit, maxZoom, pinchDown, pinchMove, pinchUp } from './camera-controls.js';
import { hoverTip, tapPet, tapWorld } from './tap-targets.js';
import { scrub } from '../pets/care/bath.js';
import { stroke } from '../pets/care/petting.js';
import { tapMess } from '../pets/care/potty.js';
import { paintDab, paintDown, paintUp } from '../pets/lookalike/paintbrush.js';
import { throwBall } from '../pets/movement/ball-play.js';
import { adoption } from '../state/adoption.js';
import { decorator } from '../state/decorator.js';
import { lookalike } from '../state/lookalike.js';
import { pointer } from '../state/pointer.js';
import { puzzle } from '../state/puzzle.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';
import { view } from '../state/view.js';

export const groundPlane = new THREE.Plane(vec3(0, 1, 0), 0);

export const updatePointer = (e) => {
  const r = canvas.getBoundingClientRect();
  pointerNdc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  raycaster.setFromCamera(pointerNdc, camera3d);
};

export const pickPet = () => {
  let b = null;
  for (const pet of adoption.previewPet ? [adoption.previewPet] : pets) {
    if (pet.root.visible) {
      const h = pet.hit(raycaster.ray);
      if (h && (!b || h.d < b.d)) {
        b = h;
      }
    }
  }
  return b;
};

export const groundPoint = () => {
  const p = vec3(0, 0, 0);
  return raycaster.ray.intersectPlane(groundPlane, p) ? p : null;
};

export const restingToyPoint = vec3(0.6, 0.03, 1);

export const wandTarget = vec3(0.3, 0.7, 1.25);

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  canvas.addEventListener('pointerdown', (e) => {
    sound.init();
    byId('tip').hidden = true;
    if (pinchDown(e)) {
      return;
    }
    updatePointer(e);
    pointer.isDown = true;
    pointer.movedDistance = 0;
    view.orbitVelocity = view.tiltVelocity = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (x) {}
    if (paintDown()) {
      pointer.draggedPet = null;
      return;
    }
    const h = pickPet();
    const isHoldingBowl = (!h || session.isMovingBowls) && grabBowl(e);
    pointer.draggedPet =
      !h || session.mode !== 'play'
        ? {
            x: e.clientX,
            o: view.orbit,
            px: e.clientX,
            py: e.clientY,
          }
        : null;
    pointer.tapHit = h;
    pointer.strokedPet = null;
    if (session.mode === 'decor' && !isHoldingBowl) {
      if (!decorDown()) {
        pointer.draggedPet = {
          x: e.clientX,
          o: pointer.panDistance,
        };
      } else {
        pointer.draggedPet = null;
      }
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (pinchMove(e)) {
      return;
    }
    updatePointer(e);
    if (pointer.isDown && carryBowl(e)) {
      return;
    }
    hoverTip(e);
    if (lookalike.activeStroke) {
      paintDab();
      return;
    }
    if (puzzle.state && puzzle.state.x) {
      const pl = new THREE.Plane(vec3(0, 0, 1), -0.9);
      const t = vec3(0, 0, 0);
      if (raycaster.ray.intersectPlane(pl, t)) {
        puzzle.state.x(t.x);
      }
    }
    if (session.tool === 'dot') {
      const f = groundPoint();
      if (f) {
        restingToyPoint.set(
          clamp(f.x, walkableBounds().x0, walkableBounds().x1),
          0.03,
          clamp(f.z, walkableBounds().z0, 2),
        );
      }
    }
    if (session.tool === 'wand' && session.mode === 'play') {
      const t = vec3(0, 0, 0);
      const pl = new THREE.Plane(vec3(0, 0, 1), -1.25);
      if (raycaster.ray.intersectPlane(pl, t)) {
        wandTarget.set(clamp(t.x, walkableBounds().x0, walkableBounds().x1), clamp(t.y, 0.18, 1.6), 1.25);
      }
    }
    if (session.mode === 'decor' && pointer.isDown) {
      if (decorator.drag) {
        decorMove();
      } else if (pointer.draggedPet) {
        pointer.panDistance = clamp(
          pointer.draggedPet.o - (e.clientX - pointer.draggedPet.x) * 0.009,
          -roomState.halfWidth * 0.7,
          roomState.halfWidth * 0.7,
        );
      }
      return;
    }
    if (pointer.isDown) {
      const q = pointerNdc.clone();
      if (pointer.strokedPet) {
        const d = q.distanceTo(pointer.strokedPet);
        pointer.movedDistance += d;
        pointer.strokeSpeed += d * 9;
      }
      pointer.strokedPet = q;
      if (pointer.draggedPet && session.tool !== 'wand' && session.tool !== 'dot') {
        if (session.mode === 'play' && !session.openGame) {
          lookBy(e.clientX - pointer.draggedPet.px, e.clientY - pointer.draggedPet.py);
          pointer.draggedPet.px = e.clientX;
          pointer.draggedPet.py = e.clientY;
        } else {
          view.orbit = clamp(pointer.draggedPet.o - (e.clientX - pointer.draggedPet.x) * 0.0035, -0.75, 0.75);
        }
      }
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (dropBowl()) {
      pinchUp(e);
      pointer.isDown = false;
      pointer.draggedPet = null;
      return;
    }
    if (pinchUp(e)) {
      pointer.isDown = false;
      pointer.draggedPet = null;
      return;
    }
    if (paintUp()) {
      pointer.isDown = false;
      pointer.draggedPet = null;
      return;
    }
    if (session.openGame) {
      if (puzzle.state && puzzle.state.tap && pointer.movedDistance < 0.08) {
        const p = groundPoint();
        if (p) {
          puzzle.state.tap(p);
        }
      }
      pointer.isDown = false;
      pointer.draggedPet = null;
      return;
    }
    if (
      session.mode === 'play' &&
      pointer.movedDistance < 0.05 &&
      (tapMess() || (session.tool === 'pet' && !session.gameButtons && openChallenge()))
    ) {
      pointer.isDown = false;
      pointer.draggedPet = null;
      return;
    }
    if (session.mode === 'decor') {
      if (decorator.drag) {
        decorator.drag = null;
        dropItem();
      }
      pointer.isDown = false;
      pointer.draggedPet = null;
      return;
    }
    if (session.mode === 'play' && pointer.movedDistance < 0.05) {
      if (activityProps.pick) {
        const c = cups.find((c) => raycaster.intersectObject(c, true).length);
        if (c) {
          activityProps.pick(c);
        }
      } else if (session.tool === 'bub') {
        const t = vec3(0, 0, 0);
        if (raycaster.ray.intersectPlane(new THREE.Plane(vec3(0, 0, 1), -1.1), t)) {
          blowBubbles(t);
        }
      } else if (session.tool === 'pet' && session.selectedPet && !session.gameButtons) {
        if (pointer.tapHit && !pointer.draggedPet) {
          tapPet(pointer.tapHit.pet);
        } else if (pointer.draggedPet) {
          tapWorld();
        }
      }
    }
    if (session.mode === 'play' && ballModels[session.tool] && pointer.movedDistance < 0.12) {
      const p = groundPoint();
      if (p) {
        throwBall(
          vec3(clamp(p.x, walkableBounds().x0, walkableBounds().x1), 0, clamp(p.z, walkableBounds().z0, 2.1)),
        );
      }
    }
    pointer.isDown = false;
    pointer.draggedPet = null;
  });
  canvas.addEventListener('pointerleave', () => {
    byId('tip').hidden = true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointercancel', (e) => {
    dropBowl();
    pinchUp(e);
    paintUp();
    pointer.isDown = false;
    pointer.draggedPet = null;
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      view.zoom = clamp(view.zoom * Math.exp(clamp(e.deltaY, -120, 120) * 0.0013), 0.42, maxZoom());
    },
    {
      passive: false,
    },
  );
  canvas.addEventListener('keydown', (e) => {
    if (puzzle.state && puzzle.state.key && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      puzzle.state.key(e.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    if (e.key === 'ArrowLeft') {
      view.orbit = clamp(view.orbit - 0.12, -maxOrbit(), maxOrbit());
    } else if (e.key === 'ArrowRight') {
      view.orbit = clamp(view.orbit + 0.12, -maxOrbit(), maxOrbit());
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      view.tilt = clamp(view.tilt + (e.key === 'ArrowUp' ? 0.08 : -0.08), -0.2, 0.75);
    } else if (e.key === '+' || e.key === '=' || e.key === '-') {
      view.zoom = clamp(view.zoom * (e.key === '-' ? 1.1 : 0.91), 0.42, maxZoom());
    } else if ((e.key === ' ' || e.key === 'Enter') && session.selectedPet && session.mode === 'play') {
      e.preventDefault();
      if (session.tool === 'bub') {
        blowBubbles(vec3(randomBetween(1.4, -1.4), 0.9, 1.1));
      } else if (ballModels[session.tool]) {
        throwBall(vec3(randomBetween(2, -2), 0, randomBetween(1, -0.6)));
      } else if (session.tool === 'dot') {
        restingToyPoint.set(randomBetween(2, -2), 0.03, randomBetween(1.6, -0.5));
      } else if (!['wand', 'fly', 'mouse'].includes(session.tool)) {
        const h = {
          p: session.selectedPet.headPos(),
          b: 'head',
        };
        for (let i = 0; i < 6; i++) {
          if (session.tool === 'pet') {
            stroke(session.selectedPet, h, 0.12, 1.6);
          } else {
            scrub(
              session.selectedPet,
              {
                p: session.selectedPet
                  .headPos()
                  .add(vec3(randomBetween(0.2, -0.2), randomBetween(0.1, -0.4), randomBetween(0.1, -0.4))),
                b: 'chest',
              },
              0.12,
            );
          }
        }
      }
    }
  });
}
