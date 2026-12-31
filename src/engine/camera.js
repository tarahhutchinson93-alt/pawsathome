import { hurdles } from '../activities/home/base-activities.js';
import { CAMERA } from '../config/camera.js';
import { hasSidePanel, isNarrowScreen, isSidewaysPhone } from '../config/layout.js';
import { extensible } from '../core/extensible.js';
import { byId, clamp, ease, lerp, smoothstep, vec3 } from '../core/helpers.js';
import { HALF_DEGREE } from '../core/units.js';
import { PREFERS_REDUCED_MOTION, camera3d, canvas, createRenderer, scene, sunLight } from './renderer.js';
import { restorePicture, watchGL } from './webgl-recovery.js';
import { walkableBounds } from '../house/pathfinding.js';
import { cameraShift, maxZoom, pinch } from '../input/camera-controls.js';
import { currentShot } from '../input/overview.js';
import { updateParkScenery } from '../outings/park.js';
import { adoption } from '../state/adoption.js';
import { clock } from '../state/clock.js';
import { decorator } from '../state/decorator.js';
import { graphics } from '../state/graphics.js';
import { outing } from '../state/outing.js';
import { pointer } from '../state/pointer.js';
import { puzzle } from '../state/puzzle.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';
import { view } from '../state/view.js';

export const cameraPosition = vec3(0, 1.6, 6);
export const cameraTarget = vec3(0, 0.5, 0.5);
export const cameraOffset = [0, 0];

export const updateCamera = extensible(function (dt, snap) {
  const shot = {
    dt,
    isInstant: snap,
  };
  startShot(shot);
  frameCurrentMode(shot);
  frameOpenGame(shot);
  frameOuting(shot);
  frameGardenEditor(shot);
  applyOverview(shot);
  applyActivityShot(shot);
  moveCamera(shot);
});

export function newView() {
  if (!graphics.isContextLost) {
    return;
  }
  const c = document.createElement('canvas');
  c.className = 'gl';
  c.setAttribute('aria-hidden', 'true');
  try {
    const r = createRenderer(c);
    watchGL(c);
    document.querySelectorAll('canvas.gl').forEach((o) => o.remove());
    canvas.before(c);
    canvas.style.opacity = 0;
    const old = graphics.renderer;
    graphics.renderer = r;
    try {
      old.dispose();
    } catch (e) {}
    restorePicture();
  } catch (e) {
    if (++graphics.recoveryAttempts < 8) {
      graphics.recoveryTimer = setTimeout(newView, 1500 * graphics.recoveryAttempts);
    } else {
      byId('lostT').textContent =
        'The picture couldn’t come back by itself. Your pets are saved. Close this tab and open the game again.';
    }
  }
}

export function startShot(shot) {
  const { start, followRate, maxPanelOrbit } = CAMERA;
  shot.isNarrow = isNarrowScreen(view.width, view.height);
  shot.hasSidePanel = hasSidePanel(view.width);
  shot.pet = session.selectedPet;
  shot.followRate = shot.isInstant ? 1 : ease(followRate, shot.dt);
  shot.targetX = 0;
  shot.targetY = start.targetY;
  shot.targetZ = start.targetZ;
  shot.distance = start.distance;
  shot.height = start.height;
  shot.shiftX = 0;
  shot.shiftY = 0;
  shot.zoom = view.zoom;
  shot.angle = clamp(view.orbit, -maxPanelOrbit, maxPanelOrbit);
  if (session.mode === 'play') {
    shot.angle = session.openGame ? 0 : view.orbit;
  }
}

/** Leaves room for an open panel: beside the scene on wide screens, below it on phones. */
function makeRoomForPanel(shot, panelId, stackedShift) {
  if (shot.hasSidePanel) {
    shot.shiftX = byId(panelId).offsetWidth / 2;
  } else {
    shot.shiftY = view.height * stackedShift;
  }
}

/** Picks the framing for whatever the player is doing. */
export function frameCurrentMode(shot) {
  const frameMode = { adopt: frameAdoption, closet: frameCloset, decor: frameDecorating };
  (frameMode[session.mode] ?? frameSelectedPet)(shot);
}

function frameAdoption(shot) {
  const { adopt, referencePetHeight } = CAMERA;
  const isMix = adoption.kind === 'mix';
  const pet = adoption.previewPet;
  const size = pet
    ? clamp((pet.root.scale.x * pet.model.H) / referencePetHeight, adopt.petSize.min, adopt.petSize.max)
    : 1;
  shot.targetY = adopt.targetY.base + adopt.targetY.perSize * size;
  shot.targetZ = adopt.targetZ;
  shot.height = adopt.height * lerp(...adopt.heightBySize, size);

  let { distance, shift } = { distance: adopt.distance.normal, shift: adopt.shift.normal };
  if (isMix) {
    distance = adopt.distance.mix;
    shift = shot.isNarrow ? adopt.shift.narrowMix : adopt.shift.mix;
  }
  if (shot.isNarrow) {
    distance = adopt.distance.narrow;
  }
  shot.distance = distance * lerp(...adopt.distanceBySize, size);
  shot.shiftY = view.height * shift;
  if (isMix && shot.isNarrow) {
    shot.distance = adopt.distance.narrowMix;
  }

  const isColorEditorOpen = !byId('tint').hidden || adoption.kind === 'pic';
  if (isColorEditorOpen) {
    shot.shiftY = 0;
    makeRoomForPanel(shot, 'adopt', adopt.shift.stacked);
    shot.distance = shot.hasSidePanel ? adopt.distance.sidePanel : adopt.distance.stacked;
  }
  if (isSidewaysPhone(view.width, view.height)) {
    shot.shiftX = byId('adopt').offsetWidth / 2;
    shot.shiftY = 0;
    shot.distance = adopt.distance.sideways;
  }
}

function frameCloset(shot) {
  const { closet } = CAMERA;
  shot.targetX = shot.isNarrow ? closet.targetX.narrow : closet.targetX.normal;
  shot.targetY = closet.targetY;
  shot.targetZ = closet.targetZ;
  shot.height = closet.height;
  shot.angle = shot.angle * closet.orbitGain + closet.startAngle;
  shot.distance = shot.hasSidePanel ? closet.distance.normal : closet.distance.stacked;
  makeRoomForPanel(shot, 'closet', closet.stackedShift);
}

/** 0 while decorating up close, 1 when zoomed out to the whole room. */
export function wholeRoomAmount() {
  if (session.mode !== 'decor') return 0;
  return clamp((view.zoom - 1) / (CAMERA.decorate.zoom.wholeRoom - 1), 0, 1);
}

/** Eases from the current framing to one that fits every wall. The panel is folded away by then. */
function frameWholeRoom(shot, amount) {
  if (!amount) return;
  const { wholeRoom } = CAMERA.decorate;
  const slope = Math.tan(camera3d.fov * HALF_DEGREE);
  const roomDepth = wholeRoom.frontZ - roomState.backZ;
  const toFitWidth = (roomState.halfWidth + wholeRoom.sideMargin) / (slope * camera3d.aspect);
  const toFitDepth = (roomDepth / 2 + wholeRoom.depthMargin) / slope;
  const reach = Math.max(toFitWidth, toFitDepth);
  const flat = Math.hypot(1, wholeRoom.heightRatio);
  shot.distance = lerp(shot.distance, reach / flat, amount);
  shot.height = lerp(shot.height, (reach * wholeRoom.heightRatio) / flat, amount);
  shot.targetX = lerp(shot.targetX, 0, amount);
  shot.targetY = lerp(shot.targetY, 0, amount);
  shot.targetZ = lerp(shot.targetZ, (wholeRoom.frontZ + roomState.backZ) / 2, amount);
  shot.shiftX = lerp(shot.shiftX, 0, amount);
  shot.shiftY = lerp(shot.shiftY, shot.hasSidePanel ? 0 : view.height * wholeRoom.panelShare, amount);
}

const WALL_TABS = ['wall', 'win', 'more', 'craft'];

function frameDecorating(shot) {
  const { decorate } = CAMERA;
  const extraWidth = roomState.halfWidth - decorate.smallestRoomHalfWidth;
  shot.targetX = pointer.panDistance;
  shot.targetY = 0;
  shot.targetZ = roomState.backZ * decorate.targetZ.perRoomDepth + decorate.targetZ.offset;
  shot.height = decorate.height;
  shot.angle = 0;
  shot.distance = decorate.distance + extraWidth * decorate.distancePerExtraWidth;
  makeRoomForPanel(shot, 'decor', decorate.stackedShift);
  if (!shot.hasSidePanel) {
    shot.distance *= decorate.stackedDistance;
  }
  if (WALL_TABS.includes(decorator.tab)) {
    const { walls } = decorate;
    shot.targetY = walls.targetY;
    shot.targetZ = roomState.backZ;
    shot.height = walls.height;
    shot.distance =
      (shot.hasSidePanel ? walls.sidePanel : walls.stacked) + extraWidth * walls.distancePerExtraWidth;
  }
  const closeness = Math.min(view.zoom, 1);
  shot.distance *= closeness;
  shot.height *= closeness;
  frameWholeRoom(shot, wholeRoomAmount());
}

/** Follows the selected pet, closer for petting and tricks, wider when two pets share a scene. */
function frameSelectedPet(shot) {
  if (shot.pet) {
    const cl =
      session.menu === 'pet' ||
      session.menu === 'wash' ||
      session.menu === 'trick' ||
      session.menu === 'pals' ||
      (session.menu === 'explore' && !session.gameButtons && !hurdles[0].visible);
    const gm = hurdles[0].visible;
    const cz = smoothstep(1, 0.6, view.zoom);
    const fo = lerp(
      gm ? 0.35 : cl ? (shot.isNarrow ? 0.96 : 0.86) : shot.isNarrow ? 0.85 : 0.6,
      1,
      Math.max(cz, smoothstep(0.3, 0.9, Math.abs(view.orbit))),
    );
    const ld = clamp(shot.pet.v, 0, 2) * 0.16;
    shot.targetX = (shot.pet.pos.x + Math.sin(shot.pet.yaw) * ld) * fo;
    shot.targetZ = 0.55 + (shot.pet.pos.z - 0.55) * lerp(cl || shot.pet.script ? 0.75 : 0.4, 1, cz);
    shot.distance = cl ? 4.65 : 5.6;
    if (shot.pet.script && shot.pet.script.ps.length > 1) {
      const o = shot.pet.script.ps.find((q) => q !== shot.pet);
      if (o.pos.y < 0.3) {
        const gp = Math.hypot(shot.pet.pos.x - o.pos.x, shot.pet.pos.z - o.pos.z);
        shot.targetX = ((shot.pet.pos.x + o.pos.x) / 2) * (shot.isNarrow ? 1 : 0.7);
        shot.targetZ = lerp(
          shot.targetZ,
          0.55 + ((shot.pet.pos.z + o.pos.z) / 2 - 0.55) * 0.85,
          shot.isNarrow ? 1 : 0,
        );
        shot.distance = 5 + (shot.isNarrow ? clamp(gp - 1.3, 0, 2.4) * 1.1 : 0);
      }
    }
    shot.height = cl ? 1.2 : 1.75;
    shot.targetY =
      lerp(
        cl ? lerp(0.6, shot.pet.model.H * shot.pet.root.scale.x * 1.3, 0.75) : 0.5,
        shot.pet.model.H * shot.pet.root.scale.x * 1.25,
        cz,
      ) +
      shot.pet.pos.y * lerp(0.75, 1, cz);
    shot.distance *= lerp(
      1,
      clamp((shot.pet.root.scale.x * shot.pet.model.H) / 0.5, 0.45, 1.75),
      cl || cz > 0.2 ? 0.62 : 0.3,
    );
  }
  shot.shiftY = view.height * (byId('tray').hidden ? 0.05 : 0.1);
}

/** Makes room for the puzzle panel. */
export function frameOpenGame(shot) {
  if (session.openGame && session.mode === 'play') {
    const { puzzle: framing } = CAMERA;
    const panel = byId('gm').classList;
    const isPanelOpen = !panel.contains('slim');
    shot.targetX = isPanelOpen && shot.pet ? shot.pet.pos.x : 0;
    shot.targetY = framing.targetY;
    shot.targetZ = framing.targetZ;
    shot.height = framing.height;
    shot.distance = isPanelOpen ? framing.distance.panel : framing.distance.scene;
    shot.shiftX = 0;
    shot.shiftY = 0;
    if (isPanelOpen) {
      makeRoomForPanel(shot, 'gm', panel.contains('tall') ? framing.shift.tall : framing.shift.normal);
    } else if (puzzle.state && puzzle.state.cam) {
      const floor = shot.isNarrow ? framing.floor.narrow : framing.floor.wide;
      const [, minDistance, halfWidth] = puzzle.state.cam;
      const distanceToFit = halfWidth / (Math.tan(camera3d.fov * HALF_DEGREE) * camera3d.aspect);
      shot.distance = Math.max(minDistance, distanceToFit) / floor.zoomOut;
      shot.height = shot.distance * floor.heightRatio;
      shot.targetY = floor.targetY;
      shot.targetZ = floor.targetZ;
      shot.shiftY = view.height * floor.shift;
    }
  }
}

/** Outings have hills, long lawns and trails that each need their own framing. */
export function frameOuting(shot) {
  const isExploring = session.mode === 'play' && !session.openGame && session.place === 'yard';
  const terrain = isExploring && CAMERA.outings[session.outingKey];
  if (terrain) {
    shot.targetY += terrain.raise;
    shot.height *= terrain.heightRatio;
  }
  if (shot.isNarrow && session.mode === 'play') {
    shot.distance *= CAMERA.narrowDistance;
  }
  if (
    session.mode === 'play' &&
    !session.openGame &&
    session.place === 'yard' &&
    session.outingKey === 'park'
  ) {
    const k = updateParkScenery(shot.isNarrow);
    if (shot.pet) {
      const o =
        shot.pet.script &&
        shot.pet.script.ps.length > 1 &&
        shot.pet.script.ps.find((q) => q !== shot.pet && q.pos.y < 0.3);
      shot.targetX = o
        ? (shot.pet.pos.x + o.pos.x) / 2
        : shot.pet.pos.x + Math.sin(shot.pet.yaw) * clamp(shot.pet.v, 0, 2) * 0.16;
      if (shot.isNarrow && shot.pet.script) {
        shot.targetY += 0.3;
      }
    }
    shot.distance *= k;
    shot.height *= lerp(1, k, 1.25);
  }
  if (outing.trailObstacles && session.mode === 'play') {
    const hw2 = Math.tan(camera3d.fov * HALF_DEGREE) * camera3d.aspect;
    shot.distance = Math.max(6.4, 2.15 / hw2);
    shot.targetX = -1.4 + hw2 * shot.distance * (shot.isNarrow ? 0.5 : 0.4);
    shot.targetZ = 0.5;
    shot.targetY = shot.isNarrow ? 0.75 : 0.6;
    shot.height = shot.distance * 0.2;
    shot.angle = clamp(view.orbit, -0.3, 0.3);
    shot.zoom = clamp(view.zoom, 0.75, 1.5);
  }
}

export function frameGardenEditor(shot) {
  if (!byId('gdn').hidden) {
    const { gardenEditor } = CAMERA;
    const pan = pointer.panDistance - view.orbit * gardenEditor.panPerOrbit;
    shot.targetX = clamp(pan, -gardenEditor.panLimit, gardenEditor.panLimit);
    shot.targetY = gardenEditor.targetY;
    shot.targetZ = gardenEditor.targetZ;
    shot.height = gardenEditor.height;
    shot.angle = 0;
    shot.zoom = 1;
    shot.distance = shot.hasSidePanel ? gardenEditor.distance.sidePanel : gardenEditor.distance.stacked;
    makeRoomForPanel(shot, 'gdn', gardenEditor.stackedShift);
  }
  if (session.openGame) {
    shot.zoom = 1;
  }
}
/** Zoomed right out: the distance per step of zoom, and how much the view leans toward your pet. */
const PLACE_VIEW = { distance: 4.9, lean: 0.6, followRate: 2 };

/** Pulls back to show the whole room or place. */
export function applyOverview(shot) {
  shot.overview = view.overviewAmount =
    session.mode === 'play' && !session.openGame && !outing.trailObstacles && byId('gdn').hidden
      ? smoothstep(maxZoom() * 0.55, maxZoom() * 0.86, shot.zoom)
      : 0;
  shot.distance *=
    session.mode === 'decor' ? 1 : session.mode === 'play' ? shot.zoom : clamp(shot.zoom, 0.6, 1.25);
  if (shot.overview) {
    const B = walkableBounds();
    // look around as you like, but a pet that is up to something stays in the picture
    if (shot.pet?.script) {
      const reach = halfWidthInView(PLACE_VIEW.distance * shot.zoom) * KEEP_IN_VIEW.zoomedOut;
      const goal = clamp(view.panX, shot.pet.pos.x - reach, shot.pet.pos.x + reach);
      view.panX = lerp(view.panX, goal, shot.isInstant ? 1 : ease(PLACE_VIEW.followRate, shot.dt));
    }
    const D = PLACE_VIEW.distance * shot.zoom * (shot.isNarrow ? 1.12 : 1);
    shot.distance = lerp(shot.distance, D, shot.overview);
    shot.height = lerp(shot.height, D * (shot.isNarrow ? 0.62 : 0.5), shot.overview);
    shot.targetX = lerp(shot.targetX, clamp(view.panX, B.x0, B.x1), shot.overview);
    shot.targetZ = lerp(shot.targetZ, (B.z0 + B.z1) / 2 - 0.3, shot.overview);
    shot.targetY = lerp(shot.targetY, 0.3, shot.overview);
    shot.angle *= 1 - shot.overview * 0.6;
    shot.shiftY *= 1 - shot.overview * (shot.isNarrow ? 1.5 : 0.6);
  } else {
    // zooming out starts from wherever your pet is
    const reach = halfWidthInView(PLACE_VIEW.distance * maxZoom()) * KEEP_IN_VIEW.zoomedOut;
    const petX = shot.pet ? shot.pet.pos.x : 0;
    const start = clamp(petX * PLACE_VIEW.lean, petX - reach, petX + reach);
    view.panX = lerp(view.panX, start, shot.isInstant ? 1 : ease(PLACE_VIEW.followRate, shot.dt));
  }
}
/** Some activities bring their own camera framing. */
export function applyActivityShot(shot) {
  const sc = currentShot();
  if (sc) {
    shot.targetX = sc[0];
    shot.targetY = sc[1];
    shot.targetZ = sc[2];
    shot.distance = Math.max(
      sc[4],
      sc[3] / 2 / (Math.tan(camera3d.fov * HALF_DEGREE) * camera3d.aspect * (shot.isNarrow ? 0.93 : 0.72)),
    );
    shot.height = shot.distance * sc[5];
    shot.angle = sc[6] || 0;
    shot.shiftX = 0;
    shot.shiftY = view.height * (shot.isNarrow ? 0.05 : 0.03);
  }
}

/** How far from the middle of the picture your pet may be, as a share of half its width. */
const KEEP_IN_VIEW = { usually: 0.5, inActivityShot: 0.75, zoomedOut: 0.8 };

const halfWidthInView = (distance) =>
  Math.tan(camera3d.fov * HALF_DEGREE) * camera3d.aspect * Math.max(distance, 1);

/** Big places are wider than the picture, so the camera has to go along wherever your pet goes. */
function keepPetInView(shot) {
  const { pet } = shot;
  const isFollowing =
    pet && session.mode === 'play' && !session.openGame && !outing.trailObstacles && byId('gdn').hidden;
  if (!isFollowing || shot.overview === 1) return;
  const hasOwnShot = Boolean(currentShot());
  // an activity frames what matters, but not while your pet is still on its way there
  if (hasOwnShot && pet.activity !== 'walk') return;
  const share = hasOwnShot ? KEEP_IN_VIEW.inActivityShot : KEEP_IN_VIEW.usually;
  const reach = halfWidthInView(shot.distance) * share;
  const followed = clamp(shot.targetX, pet.pos.x - reach, pet.pos.x + reach);
  shot.targetX = lerp(followed, shot.targetX, hasOwnShot ? 0 : shot.overview);
}

export function moveCamera(shot) {
  {
    const fz =
      session.mode === 'play' && !session.openGame
        ? smoothstep(1.25, 2.6, shot.zoom) * (1 - shot.overview)
        : 0;
    if (fz) {
      shot.targetX = lerp(shot.targetX, shot.targetX * 0.35, fz);
      shot.targetZ = lerp(shot.targetZ, session.place === 'yard' ? -0.6 : roomState.backZ * 0.3 + 0.4, fz);
      shot.targetY = lerp(shot.targetY, 0.35, fz);
    }
    keepPetInView(shot);
    const c = cameraShift;
    const R0 = Math.hypot(shot.distance, shot.height);
    const el0 = clamp(
      fz * 0.16 +
        Math.atan2(shot.height, shot.distance) +
        (session.mode === 'play' && !session.openGame && byId('gdn').hidden ? view.tilt : 0),
      0.03,
      1.25,
    );
    const e2 = shot.isInstant
      ? 1
      : (pointer.isDown && pointer.draggedPet) || pinch
        ? ease(16, shot.dt)
        : shot.followRate;
    const e3 = shot.isInstant ? 1 : ease(4.2, shot.dt);
    c.a = lerp(c.a, shot.angle, e2);
    c.e = lerp(c.e, el0, e2);
    c.r = lerp(c.r, R0, shot.isInstant ? 1 : pinch ? ease(16, shot.dt) : ease(5, shot.dt));
    c.x = lerp(c.x, shot.targetX, e3);
    c.y = lerp(c.y, shot.targetY, e3);
    c.z = lerp(c.z, shot.targetZ, e3);
    cameraTarget.set(c.x, c.y, c.z);
    cameraPosition.set(
      c.x + Math.sin(c.a) * Math.cos(c.e) * c.r,
      c.y + Math.sin(c.e) * c.r,
      c.z + Math.cos(c.a) * Math.cos(c.e) * c.r,
    );
  }
  camera3d.position.copy(cameraPosition);
  if (scene.fog && !session.openGame) {
    const f = scene.fog;
    const x = Math.max(0, cameraShift.r - 6.5);
    if (f.nx == null) {
      f.nx = 0;
    }
    f.near += x - f.nx;
    f.far += (x - f.nx) * 1.3;
    f.nx = x;
  }
  {
    const lx = Math.max(roomState.halfWidth - 0.5, cameraShift.r > 7 ? 99 : 0);
    if (session.place !== 'yard' && session.mode === 'play') {
      camera3d.position.x = clamp(camera3d.position.x, -lx, lx);
      camera3d.position.y = Math.max(0.22, camera3d.position.y);
      camera3d.position.z = Math.max(camera3d.position.z, roomState.backZ + 0.6);
    } else if (session.mode === 'play') {
      camera3d.position.y = Math.max(0.22, camera3d.position.y);
    }
    const sx = Math.round(cameraTarget.x * 2) / 2;
    if (sunLight.target.position.x !== sx) {
      sunLight.target.position.x = sx;
      sunLight.position.x = sx - 3.4;
    }
  }
  if (!PREFERS_REDUCED_MOTION) {
    camera3d.position.y += Math.sin(clock.now * 0.5) * 0.012;
  }
  camera3d.lookAt(cameraTarget);
  cameraOffset[0] = lerp(cameraOffset[0], shot.shiftX, shot.followRate);
  cameraOffset[1] = lerp(cameraOffset[1], shot.shiftY, shot.followRate);
  camera3d.setViewOffset(view.width, view.height, cameraOffset[0], cameraOffset[1], view.width, view.height);
}
