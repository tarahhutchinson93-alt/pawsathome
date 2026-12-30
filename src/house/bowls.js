/**
 * The food and water bowls. Each can stand anywhere, and every place remembers its own spots.
 */
import * as THREE from 'three';
import { BOWLS } from '../config/bowls.js';
import { HALF_PI } from '../core/units.js';
import { scene } from '../engine/renderer.js';
import { buildNavGrid, furnitureObstacles, isInsideObstacle, walkableBounds } from './pathfinding.js';
import { currentPlaceKey } from './travel.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { props } from '../state/props.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';

export const BOWL_KINDS = ['food', 'water'];

export const bowlMesh = (kind) => (kind === 'food' ? props.bowls.F : props.bowls.W);

export const bowlPosition = (kind) => bowlMesh(kind).position;

const otherBowl = (kind) => (kind === 'food' ? 'water' : 'food');

/** Puts both bowls where the player left them in the current place. */
export function placeBowls() {
  const spots = savedGame.bowlSpots[currentPlaceKey()] ?? {};
  for (const kind of BOWL_KINDS) {
    const [x, z] = spots[kind] ?? BOWLS.defaultSpots[kind];
    bowlPosition(kind).set(x, 0, z);
  }
}

/** Obstacles in the shape pathfinding uses: x, z, turn, width, depth. */
export const bowlObstacles = () =>
  BOWL_KINDS.map((kind) => [bowlPosition(kind).x, bowlPosition(kind).z, 0, BOWLS.width, BOWLS.depth]);

export function distanceToNearestBowl(x, z) {
  if (!props.bowls.visible) return Infinity;
  return Math.min(
    ...BOWL_KINDS.map((kind) => Math.hypot(x - bowlPosition(kind).x, z - bowlPosition(kind).z)),
  );
}

function isOutsidePlace(x, z) {
  if (session.place === 'yard') {
    const area = walkableBounds();
    return x < area.x0 || x > area.x1 || z < area.z0 || z > area.z1;
  }
  const reach = BOWLS.radius;
  return (
    Math.abs(x) > roomState.halfWidth - reach || z < roomState.backZ + reach || z > BOWLS.roomFrontZ - reach
  );
}

function isInDoorway(x, z) {
  const { depth, fromZ, toZ } = BOWLS.doorway;
  return session.place !== 'yard' && x > roomState.halfWidth - depth && z > fromZ && z < toZ;
}

/** Why a bowl can't stand here, or an empty string when it can. */
export function bowlProblem(kind, x, z) {
  if (isOutsidePlace(x, z)) return 'The bowl has to stay inside.';
  if (isInDoorway(x, z)) return 'Keep the doorway clear.';
  if (isInsideObstacle(furnitureObstacles(), x, z, BOWLS.radius)) return 'Something is in the way there.';
  const other = bowlPosition(otherBowl(kind));
  if (Math.hypot(x - other.x, z - other.z) < BOWLS.minGap) return 'The other bowl is there.';
  return '';
}

/** Where a pet can stand to reach a bowl, `reach` meters away. Facing the player is the first choice. */
export function spotAtBowl(kind, reach) {
  const bowl = bowlPosition(kind);
  const other = bowlPosition(otherBowl(kind));
  const obstacles = furnitureObstacles();
  const area = walkableBounds();
  const spots = BOWLS.approachAngles.map((angle) => ({
    angle,
    x: bowl.x - Math.sin(angle) * reach,
    z: bowl.z - Math.cos(angle) * reach,
  }));
  const isFree = ({ x, z }) =>
    x > area.x0 - BOWLS.edgeSlack &&
    x < area.x1 + BOWLS.edgeSlack &&
    z > area.z0 - BOWLS.edgeSlack &&
    z < area.z1 + BOWLS.edgeSlack &&
    Math.hypot(x - other.x, z - other.z) > BOWLS.elbowRoom &&
    !isInsideObstacle(obstacles, x, z, BOWLS.elbowRoom / 2);
  return spots.find(isFree) ?? spots[0];
}

let marker = null;

/** A ring under a carried bowl: green where it can stand, red where it can't. */
export function showBowlMarker(kind, isAllowed) {
  if (!marker) {
    marker = new THREE.Mesh(
      new THREE.RingGeometry(BOWLS.radius, BOWLS.radius * 1.35, 36),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false }),
    );
    marker.rotation.x = -HALF_PI;
    scene.add(marker);
  }
  marker.visible = true;
  marker.material.color.set(isAllowed ? '#58b368' : '#e0483c');
  marker.position.set(bowlPosition(kind).x, BOWLS.markerHeight, bowlPosition(kind).z);
}

export function hideBowlMarker() {
  if (marker) marker.visible = false;
}

export function rememberBowl(kind) {
  const { x, z } = bowlPosition(kind);
  const spots = (savedGame.bowlSpots[currentPlaceKey()] ??= {});
  spots[kind] = [Number(x.toFixed(2)), Number(z.toFixed(2))];
  buildNavGrid();
  saveGame();
}
