/**
 * Where your crafts are: in storage, on a wall, on top of a piece of furniture or on the keepsake shelf.
 *
 * A craft on show has `at`. On a wall that is `{ r: room, x, y, s: size }`. On furniture it is
 * `{ r: room, k: furniture, i: which one of that kind, p: which spot on it }`. The keepsake shelf uses `on`.
 */
import * as THREE from 'three';
import { craftModel } from './craft-models.js';
import { SHELF_KEY, keptCrafts, restockShelves } from './keepsakes.js';
import { CRAFT_DISPLAY } from '../config/crafts.js';
import { clamp } from '../core/helpers.js';
import { matte } from '../engine/materials.js';
import { roomGroup } from '../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../engine/shapes.js';
import { wood } from '../engine/surface-materials.js';
import { FURNITURE } from '../house/furniture-catalog.js';
import { stowItem } from '../house/decorating.js';
import { buildRoom } from '../house/room-builder.js';
import { ROOMS } from '../house/room-styles.js';
import { decorator } from '../state/decorator.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';

const { wall, furniture } = CRAFT_DISPLAY;
const DOWN = new THREE.Vector3(0, -1, 0);
const AWAY = new THREE.Vector3(0, 0, -1);

/** Built once per craft, because every one paints its own picture. */
const models = new Map();
/** The flat spots on top of each kind and size of furniture. */
const spotCache = new Map();

const isOnWall = (craft) => craft.at && craft.at.k === undefined;
const isHere = (craft) => craft.at?.r === session.roomKey;

const HANGS_FLAT = ['frame', 'plaque', 'ornament'];

/** Things that stand get a little ledge of their own on the wall. */
function wallModel(craft) {
  const model = craftModel(craft);
  if (craft.o === 'ornament') {
    // on a wall it hangs from a pin instead of its little stand
    for (const part of model.children.filter((child) => child.userData.isStand)) model.remove(part);
    model.add(
      cylinder(0.004, 0.004, 0.1, matte('#d9b25a'), 0, 0.4, 0, 6),
      sphere(0.014, matte('#d9b25a'), 0, 0.45, 0),
    );
  }
  if (HANGS_FLAT.includes(craft.o)) return model;
  const ledge = wood('#c98d58');
  model.add(
    roundedBox(0.44, 0.035, 0.26, 0.012, ledge, 0, -0.018, 0),
    roundedBox(0.035, 0.12, 0.15, 0.01, ledge, -0.14, -0.09, -0.05),
    roundedBox(0.035, 0.12, 0.15, 0.01, ledge, 0.14, -0.09, -0.05),
  );
  return model;
}

export function displayedModel(craft) {
  const key = `${craft.u}-${isOnWall(craft) ? 'wall' : 'top'}`;
  if (!models.has(key)) {
    const model = group(isOnWall(craft) ? wallModel(craft) : craftModel(craft));
    models.set(key, model);
  }
  const model = models.get(key);
  model.userData.craft = craft;
  return model;
}

const itemsOf = (key) => roomState.items.filter((item) => item.k === key);
const itemUnder = ({ k, i }) => itemsOf(k)[i];

/** Every spot on top of a piece of furniture that is flat and wide enough for a craft. */
function spotsOn(item) {
  const size = item.F.w / FURNITURE[item.k].w;
  const key = `${item.k}-${size}`;
  if (spotCache.has(key)) return spotCache.get(key);
  if (item.F.craftSpots) {
    const madeForIt = item.F.craftSpots.map((spot) => spot.map((value) => value * size));
    spotCache.set(key, madeForIt);
    return madeForIt;
  }
  const ray = new THREE.Raycaster();
  const solid = [];
  item.o.updateMatrixWorld(true);
  item.o.traverse((part) => part.isMesh && !part.material.transparent && solid.push(part));
  const heightAt = (x, z) => {
    ray.set(item.o.localToWorld(new THREE.Vector3(x, furniture.lookFrom, z)), DOWN);
    const [hit] = ray.intersectObjects(solid, false);
    return hit ? hit.point.y : 0;
  };
  const spots = [];
  const half = item.F.w / 2 - furniture.edge;
  for (let x = -half; x <= half + furniture.level; x += furniture.step) {
    const last = spots.at(-1);
    if (last && x - last[0] < furniture.apart) continue;
    const z = furniture.depths.find((depth) => {
      const height = heightAt(x, depth);
      return (
        height > furniture.lowest &&
        height < furniture.highest &&
        furniture.feet.every(([dx, dz]) => Math.abs(heightAt(x + dx, depth + dz) - height) < furniture.level)
      );
    });
    if (z !== undefined) spots.push([x, heightAt(x, z), z]);
  }
  spotCache.set(key, spots);
  return spots;
}

/** Off the walls and furniture for a moment, so that clearing a room does not throw them away. */
const takeDownCrafts = () => models.forEach((model) => model.removeFromParent());

/** Puts every craft that belongs in this room where it goes, and drops places that no longer exist. */
export function showCrafts() {
  takeDownCrafts();
  if (session.place === 'yard') return;
  for (const craft of keptCrafts()) {
    if (!isHere(craft)) continue;
    if (isOnWall(craft)) {
      const { x, y, s } = craft.at;
      const model = displayedModel(craft);
      model.scale.setScalar(s);
      model.position.set(x, y, roomState.backZ + (HANGS_FLAT.includes(craft.o) ? wall.flat : wall.ledge * s));
      roomGroup.add(model);
      continue;
    }
    const item = itemUnder(craft.at);
    const spot = item && spotsOn(item)[craft.at.p];
    if (!spot) {
      craft.at = null;
      continue;
    }
    const model = displayedModel(craft);
    model.position.set(...spot);
    model.scale.setScalar(furniture.size);
    item.o.add(model);
  }
}

/* ---------- walls ---------- */

export const wallLimits = () => ({
  left: -roomState.halfWidth + wall.fromCorner,
  right: roomState.halfWidth - wall.fromCorner,
  bottom: wall.lowest,
  top: wall.highest,
});

/** What covers this part of the wall: nothing, 'wall' (a window, a picture) or 'furniture'. */
export function whatIsInTheWay(x, y, size) {
  const ray = new THREE.Raycaster();
  let inTheWay = '';
  roomGroup.updateMatrixWorld(true);
  for (const [dx, dy] of wall.corners) {
    ray.set(new THREE.Vector3(x + dx * size, y + dy * size, wall.lookFrom), AWAY);
    const [hit] = ray.intersectObject(roomGroup, true);
    if (!hit || hit.point.z < roomState.backZ + wall.touching) continue;
    let part = hit.object;
    while (part && !part.userData.it) part = part.parent;
    if (!part) return 'wall';
    inTheWay = 'furniture';
  }
  return inTheWay;
}

function freeWallSpot(size) {
  const { right } = wallLimits();
  for (const y of wall.rows)
    for (let x = 0; x <= right; x += wall.step)
      for (const side of [1, -1]) if (!whatIsInTheWay(x * side, y, size)) return [x * side, y];
  return null;
}

/** Hangs a craft in the first free spot. Returns false when the wall is full. */
export function hangOnWall(craft) {
  const before = craft.at;
  craft.at = null;
  showCrafts();
  const spot = freeWallSpot(wall.sizes[1]) ?? freeWallSpot(wall.sizes[0]);
  if (!spot) {
    craft.at = before;
    showCrafts();
    return false;
  }
  const size = whatIsInTheWay(...spot, wall.sizes[1]) ? wall.sizes[0] : wall.sizes[1];
  Object.assign(craft, { on: 0, at: { r: session.roomKey, x: spot[0], y: spot[1], s: size } });
  restockShelves();
  showCrafts();
  return true;
}

/** Moves a craft along the wall. Returns false if a window or another picture is there. */
export function moveOnWall(craft, x, y, size = craft.at.s) {
  const { left, right, bottom, top } = wallLimits();
  const model = displayedModel(craft);
  model.removeFromParent();
  const toX = clamp(x, left, right);
  const toY = clamp(y, bottom, top);
  const isFree = whatIsInTheWay(toX, toY, size) !== 'wall';
  if (isFree) Object.assign(craft.at, { x: +toX.toFixed(2), y: +toY.toFixed(2), s: size });
  showCrafts();
  return isFree;
}

export function resizeOnWall(craft) {
  const next = wall.sizes[(wall.sizes.indexOf(craft.at.s) + 1) % wall.sizes.length];
  return moveOnWall(craft, craft.at.x, craft.at.y, next);
}

/* ---------- furniture ---------- */

/** All the spots on furniture in this room, as [furniture key, which one, which spot]. */
function furnitureSpots() {
  return CRAFT_DISPLAY.surfaces.flatMap((key) =>
    itemsOf(key).flatMap((item, i) => spotsOn(item).map((_, p) => ({ r: session.roomKey, k: key, i, p }))),
  );
}

const isSameSpot = (a, b) => a && a.r === b.r && a.k === b.k && a.i === b.i && a.p === b.p;

export const hasFurnitureSpot = () => furnitureSpots().length > 0;

/** Stands a craft on the next free spot. Returns the name of what it stands on, or '' if all are taken. */
export function standOnFurniture(craft) {
  const spots = furnitureSpots();
  const now = spots.findIndex((spot) => isSameSpot(craft.at, spot));
  for (let step = 1; step <= spots.length; step++) {
    const spot = spots[(now + step + spots.length) % spots.length];
    if (keptCrafts().some((other) => other !== craft && isSameSpot(other.at, spot))) continue;
    Object.assign(craft, { on: 0, at: spot });
    restockShelves();
    showCrafts();
    return itemUnder(spot).F.n;
  }
  return '';
}

/** Whatever stands on a piece goes back in storage when the piece does. */
function clearOff(item) {
  const index = itemsOf(item.k).indexOf(item);
  for (const craft of keptCrafts()) {
    if (!isHere(craft) || craft.at.k !== item.k) continue;
    if (craft.at.i === index) craft.at = null;
    else if (craft.at.i > index) craft.at.i--;
  }
}

/* ---------- everywhere ---------- */

export function putInStorage(craft) {
  craft.on = 0;
  craft.at = null;
  restockShelves();
  showCrafts();
}

export function whereIs(craft) {
  if (craft.on) return 'Keepsake shelf';
  if (!craft.at) return 'In storage';
  const room = ROOMS[craft.at.r]?.n ?? 'Home';
  return `${isOnWall(craft) ? 'On the wall' : 'On furniture'} · ${room}`;
}

export const isOnThisWall = (craft) => Boolean(craft?.at) && isOnWall(craft) && isHere(craft);

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  buildRoom.extend(
    (base) =>
      function () {
        takeDownCrafts();
        base();
        showCrafts();
      },
  );
  stowItem.extend(
    (base) =>
      function () {
        if (decorator.selected && decorator.selected.k !== SHELF_KEY) clearOff(decorator.selected);
        base();
        showCrafts();
      },
  );
}
