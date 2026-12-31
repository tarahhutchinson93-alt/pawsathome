/**
 * Decorating
 */
import * as THREE from 'three';
import { sound } from '../audio/sound-effects.js';
import { BOWLS } from '../config/bowls.js';
import { CAMERA } from '../config/camera.js';
import { extensible } from '../core/extensible.js';
import { byId, clamp, color, vec3 } from '../core/helpers.js';
import { wholeRoomAmount } from '../engine/camera.js';
import { canvas, roomGroup, scene } from '../engine/renderer.js';
import { showHome } from '../game/scenes.js';
import { pets, raycaster, say } from '../game/session.js';
import { bowlObstacles } from './bowls.js';
import { FURNITURE } from './furniture-catalog.js';
import { suitsRoom } from './furniture/define-furniture.js';
import { openGarden } from './garden-customizer.js';
import { buildNavGrid, freeCell } from './pathfinding.js';
import {
  buildRoom,
  createFurnitureItem,
  currentHome,
  fitToRoom,
  flatten,
  updateRoomLights,
} from './room-builder.js';
import { decorMore, itemMore } from './room-customizer.js';
import { FLOORS, ROOMS, ROOM_SIZES, WALLPAPERS, WALL_COLORS } from './room-styles.js';
import { isTrip, petsHere, visitPlace } from './travel.js';
import { groundPoint } from '../input/pointer-input.js';
import { isHexColor } from '../pets/body/body-builder.js';
import { endBath } from '../pets/care/bath.js';
import { isPetFree } from '../pets/social/together.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { localPoint, stopAll } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { decorator } from '../state/decorator.js';
import { graphics } from '../state/graphics.js';
import { pointer } from '../state/pointer.js';
import { props } from '../state/props.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';
import { view } from '../state/view.js';
import { thumbnailCache } from '../ui/closet.js';
import { createElement } from '../ui/hud.js';
import { zoomIcon } from '../ui/icons.js';
import { chipRow, sectionHeading } from '../wardrobe/design-studio.js';

export const ownedCount = (k) => savedGame.store[k] || 0;

export function canPlace(it) {
  const F = it.F;
  const p = it.o.position;
  const r = it.o.rotation.y;
  const cr = Math.abs(Math.cos(r));
  const sr = Math.abs(Math.sin(r));
  const ex = (F.w * cr + F.d * sr) / 2;
  const ez = (F.w * sr + F.d * cr) / 2;
  if (
    p.x - ex < -roomState.halfWidth - 0.02 ||
    p.x + ex > roomState.halfWidth + 0.02 ||
    p.z - ez < roomState.backZ - 0.06 ||
    p.z + ez > 2.9
  ) {
    return 'It has to fit inside the room';
  }
  if (F.flat) {
    return '';
  }
  const cor = (o, F) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => localPoint(o, (a * F.w) / 2, (b * F.d) / 2));
  const A = cor(it.o, F);
  if (p.x + ex > roomState.halfWidth - 0.95 && p.z + ez > 0.85 && p.z - ez < 2.6) {
    return 'Keep the doorway clear';
  }
  const inP = A.concat([[p.x, p.z]]).some(([x, z]) => (x / 1.55) ** 2 + ((z - 0.85) / 0.95) ** 2 < 1);
  if (inP) {
    return 'Leave the middle free for playing';
  }
  for (const q of [
    ...roomState.items,
    ...bowlObstacles().map(([x, z]) => ({
      F: { w: BOWLS.radius * 2, d: BOWLS.radius * 2 },
      o: { position: { x, z }, rotation: { y: 0 } },
    })),
  ]) {
    if (q === it || q.F.flat) {
      continue;
    }
    const B = cor(q.o, q.F);
    let sep = false;
    for (const P of [A, B]) {
      for (let i = 0; i < 4 && !sep; i++) {
        const a = P[i];
        const b = P[(i + 1) % 4];
        const n = [b[1] - a[1], a[0] - b[0]];
        const pr = (Q) => {
          const v = Q.map((k) => k[0] * n[0] + k[1] * n[1]);
          return [Math.min(...v), Math.max(...v)];
        };
        const u = pr(A);
        const v = pr(B);
        const e = 0.02 * Math.hypot(...n);
        if (u[1] < v[0] + e || v[1] < u[0] + e) {
          sep = true;
        }
      }
    }
    if (!sep) {
      return 'That spot is taken';
    }
  }
  return '';
}

export function drawSelectionRing() {
  if (!decorator.ring) {
    decorator.ring = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    decorator.ring.rotation.order = 'YXZ';
    scene.add(decorator.ring);
  }
  decorator.ring.visible = session.mode === 'decor' && !!decorator.selected;
  if (decorator.selected) {
    const bad = canPlace(decorator.selected);
    decorator.ring.position.set(decorator.selected.o.position.x, 0.05, decorator.selected.o.position.z);
    decorator.ring.rotation.set(-Math.PI / 2, decorator.selected.o.rotation.y, 0);
    decorator.ring.scale.set(decorator.selected.F.w + 0.14, decorator.selected.F.d + 0.14, 1);
    decorator.ring.material.color.set(bad ? '#e0483c' : '#58b368');
    return bad;
  }
}

export function storeItemPosition(it) {
  it.a[1] = +it.o.position.x.toFixed(2);
  it.a[2] = +it.o.position.z.toFixed(2);
  it.a[3] = +it.o.rotation.y.toFixed(3);
  it.ok = it.a.slice(1, 4);
}

let zoomBeforeDecorating = 1;

export const isSeeingWholeRoom = () => wholeRoomAmount() > 0.5;

export function toggleWholeRoom() {
  view.zoom = isSeeingWholeRoom() ? 1 : CAMERA.decorate.zoom.wholeRoom;
  pointer.panDistance = 0;
  sound.pop();
}

/** Keeps the See all button and the folded-away list in step with pinching and scrolling. */
export function updateDecorPanel() {
  const isWhole = isSeeingWholeRoom();
  const panel = byId('decor');
  const button = byId('dZoom');
  if (session.mode !== 'decor' || (button.dataset.whole === String(isWhole) && button.textContent)) return;
  button.dataset.whole = String(isWhole);
  button.innerHTML = zoomIcon(isWhole) + `<span>${isWhole ? 'Closer' : 'Whole room'}</span>`;
  panel.classList.toggle('folded', isWhole);
}

export function openDecor() {
  if (!pets.length) {
    return;
  }
  stopAll();
  endBath();
  if (session.place === 'yard') {
    if (isTrip(session.outingKey)) {
      visitPlace('living');
      return openDecor();
    }
    return openGarden();
  }
  session.mode = 'decor';
  zoomBeforeDecorating = view.zoom;
  view.zoom = 1;
  pointer.panDistance = 0;
  props.ball.on = false;
  props.ball.o.visible = props.wand.visible = false;
  props.bowls.visible = true;
  byId('decor').hidden = false;
  byId('top').hidden = byId('foot').hidden = true;
  decorator.selected = null;
  roomState.items.forEach(storeItemPosition);
  drawDecor();
}

export function closeDecor() {
  if (decorator.selected && canPlace(decorator.selected)) {
    revertItem(decorator.selected);
  }
  decorator.selected = null;
  decorator.craft = null;
  drawSelectionRing();
  byId('decor').hidden = true;
  furnitureThumbnailTools = [];
  buildNavGrid();
  updateRoomLights();
  for (const pet of pets) {
    const c = freeCell(pet.pos.x, pet.pos.z);
    pet.pos.set(c[0], 0, c[1]);
    pet.ground();
  }
  view.zoom = zoomBeforeDecorating;
  showHome();
  saveGame();
  say('Lovely. The pets are coming to inspect it.');
  for (const p of petsHere()) {
    if (isPetFree(p)) {
      p.novel = clock.now + 45;
    }
  }
}

export function revertItem(it) {
  it.o.position.x = it.ok[0];
  it.o.position.z = it.ok[1];
  it.o.rotation.y = it.ok[2];
  storeItemPosition(it);
}

export function pickItem(it) {
  if (decorator.selected && decorator.selected !== it && canPlace(decorator.selected)) {
    revertItem(decorator.selected);
  }
  decorator.selected = it;
  drawSelectionRing();
  drawDecor();
}

export const dropItem = extensible(function () {
  if (!decorator.selected) {
    return;
  }
  const b = drawSelectionRing();
  if (b) {
    decorNote(b);
    revertItem(decorator.selected);
    drawSelectionRing();
  } else {
    storeItemPosition(decorator.selected);
    sound.pop();
    saveGame();
  }
});

export let decorNoteTimer = 0;

export function decorNote(t) {
  byId('dT').textContent = t;
  clearTimeout(decorNoteTimer);
  decorNoteTimer = setTimeout(
    () =>
      (byId('dT').textContent = currentHome().nm
        ? 'Decorate ' + currentHome().nm
        : 'Decorate the ' + ROOMS[session.roomKey].n.toLowerCase()),
    2200,
  );
}

/** How far apart the spots to try are, and how close to the wall and to the viewer they may be. */
const PLACING = { step: 0.3, fromWall: 0.15, nearest: 2.4 };

/** Puts an item in the first spot where it fits, starting from the back wall. Returns false if there is none. */
function moveToFreeSpot(item) {
  const { step, fromWall, nearest } = PLACING;
  for (let z = roomState.backZ + item.F.d / 2 + fromWall; z < nearest; z += step)
    for (let x = 0; x < roomState.halfWidth; x += step)
      for (const side of [-1, 1]) {
        item.o.position.x = x * side;
        item.o.position.z = z;
        if (!canPlace(item)) return true;
      }
  return false;
}

/** Puts something new in the current room by itself, or in storage when there is no space. */
export function deliverFurniture(key) {
  const item = createFurnitureItem([key, 0, 0, 0, 0]);
  roomState.items.push(item);
  if (!moveToFreeSpot(item)) {
    roomState.items.pop();
    savedGame.store[key] = (savedGame.store[key] || 0) + 1;
    return false;
  }
  roomGroup.add(item.o);
  currentHome().it.push(item.a);
  storeItemPosition(item);
  buildNavGrid();
  return true;
}

export function addFurn(k) {
  const F = FURNITURE[k];
  if (F.one && Object.values(savedGame.homes).some((h) => h.it.some((a) => a[0] === k))) {
    return decorNote('You already have one out');
  }
  if (currentHome().it.length >= 30) {
    return decorNote('This room is full');
  }
  if (!ownedCount(k)) {
    if (savedGame.coins < F.p) {
      return decorNote('Needs ' + (F.p - savedGame.coins) + ' more coins');
    }
    savedGame.coins -= F.p;
    savedGame.store[k] = 1;
    if (F.p) {
      sound.coin();
    }
  }
  const it = createFurnitureItem([k, 0, 0, 0, 0]);
  roomGroup.add(it.o);
  roomState.items.push(it);
  let ok = moveToFreeSpot(it);
  if (F.flat) {
    it.o.position.set(0, 0.02, 0.85);
    ok = true;
  }
  if (!ok) {
    roomGroup.remove(it.o);
    roomState.items.pop();
    return decorNote('No space left. Try a bigger room');
  }
  savedGame.store[k]--;
  currentHome().it.push(it.a);
  storeItemPosition(it);
  sound.pop();
  it.o.scale.setScalar(0.01);
  it.grow = 1;
  decorator.tab === 'furn';
  pickItem(it);
  saveGame();
}

export const stowItem = extensible(function () {
  if (!decorator.selected) {
    return;
  }
  const it = decorator.selected;
  roomGroup.remove(it.o);
  roomState.items.splice(roomState.items.indexOf(it), 1);
  currentHome().it.splice(currentHome().it.indexOf(it.a), 1);
  savedGame.store[it.k] = (savedGame.store[it.k] || 0) + 1;
  decorator.selected = null;
  drawSelectionRing();
  sound.pop();
  drawDecor();
  saveGame();
});

export function recolorItem(i) {
  const it = decorator.selected;
  if (typeof i === 'number') {
    it.a[4] = i;
    it.a[5] = 0;
  }
  const n = createFurnitureItem(it.a);
  roomGroup.remove(it.o);
  roomGroup.add(n.o);
  n.ok = it.ok;
  roomState.items[roomState.items.indexOf(it)] = n;
  decorator.selected = n;
  sound.pop();
  drawDecor();
  saveGame();
}

export let furnitureThumbnailTools = [];

export function furnThumb() {
  if (!furnitureThumbnailTools.length) {
    return;
  }
  const [c, k, key] = furnitureThumbnailTools.shift();
  const F = FURNITURE[k];
  const o = F.mk(F.cols[0]);
  const vis = scene.children.filter((q) => !q.isLight && q.visible);
  vis.forEach((q) => (q.visible = false));
  scene.add(o);
  const bg = scene.background;
  const fg = scene.fog;
  scene.background = color('#fbe6c6');
  scene.fog = null;
  const b = new THREE.Box3().setFromObject(o);
  const ce = b.getCenter(vec3(0, 0, 0));
  const r = b.getSize(vec3(0, 0, 0)).length() / 2;
  const q = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
  q.position.copy(ce).add(
    vec3(0.55, F.flat ? 1.2 : 0.5, 1)
      .normalize()
      .multiplyScalar(r * 3.5),
  );
  q.lookAt(ce);
  const dp = graphics.renderer.getPixelRatio();
  const sz = Math.min(160 / dp, canvas.clientHeight, canvas.clientWidth);
  graphics.renderer.setViewport(0, 0, sz, sz);
  graphics.renderer.setScissor(0, 0, sz, sz);
  graphics.renderer.setScissorTest(true);
  graphics.renderer.render(scene, q);
  graphics.renderer.setScissorTest(false);
  graphics.renderer.setViewport(0, 0, view.width, view.height);
  const px = Math.floor(sz * dp);
  c.getContext('2d').drawImage(canvas, 0, canvas.height - px, px, px, 0, 0, 160, 160);
  const cc = document.createElement('canvas');
  cc.width = cc.height = 160;
  cc.getContext('2d').drawImage(c, 0, 0);
  thumbnailCache[key] = cc;
  scene.remove(o);
  flatten(o);
  vis.forEach((q) => (q.visible = true));
  scene.background = bg;
  scene.fog = fg;
}

/** Shelves named after a kind of room show what suits it, wherever you are. */
const ROOM_SHELVES = ['patio', 'living', 'bedroom'];
const SHELVES = [
  ['room', 'For this room'],
  ['patio', 'Patio'],
  ['living', 'Living room'],
  ['bedroom', 'Bedroom'],
  ['all', 'Everything'],
  ['mine', 'In storage'],
];

function furnitureShown() {
  const everything = Object.entries(FURNITURE);
  if (decorator.shelf === 'mine') return everything.filter(([key]) => ownedCount(key));
  if (decorator.shelf === 'room' || ROOM_SHELVES.includes(decorator.shelf)) {
    const roomKey = decorator.shelf === 'room' ? session.roomKey : decorator.shelf;
    const madeForRooms = ([, piece]) => (piece.rooms ? 1 : 0);
    return everything
      .filter(([key]) => suitsRoom(key, roomKey))
      .sort((a, b) => madeForRooms(b) - madeForRooms(a));
  }
  return everything;
}

function shelfPicker() {
  const row = createElement('div');
  row.className = 'chips wide';
  row.append(
    ...SHELVES.map(([key, label]) =>
      createElement(
        'button',
        label,
        () => {
          decorator.shelf = key;
          sound.pop();
          drawDecor();
          byId('dItems').scrollTop = 0;
        },
        decorator.shelf === key,
      ),
    ),
  );
  return row;
}

export const drawDecor = extensible(function () {
  const h = currentHome();
  const L = byId('dItems');
  const top = L.scrollTop;
  const fid = document.activeElement && document.activeElement.id;
  byId('dT').textContent = currentHome().nm
    ? 'Decorate ' + currentHome().nm
    : 'Decorate the ' + ROOMS[session.roomKey].n.toLowerCase();
  byId('dN').textContent = savedGame.coins + ' coins to spend';
  byId('dTabs').replaceChildren(
    ...[
      ['furn', 'Furniture'],
      ['wall', 'Walls'],
      ['floor', 'Floor'],
      ['win', 'Windows'],
      ['more', 'Finishing'],
      ['size', 'Space'],
      ['craft', 'Crafts'],
    ].map(([k, n]) => {
      const b = createElement(
        'button',
        n,
        () => {
          decorator.tab = k;
          sound.pop();
          drawDecor();
          byId('dItems').scrollTop = 0;
        },
        decorator.tab === k,
      );
      b.id = 'dt-' + k;
      return b;
    }),
  );
  furnitureThumbnailTools = [];
  const redo = () => {
    buildRoom();
    roomState.items.forEach(storeItemPosition);
    decorator.selected = null;
    drawSelectionRing();
    sound.pop();
    drawDecor();
    saveGame();
  };
  const sw = (cs, cur, f, n) => {
    const r = createElement('div');
    r.className = 'sw wide';
    cs.forEach((c, i) => {
      const b = createElement('button', null, () => f(c, i), cur === c);
      b.style.background = c;
      b.id = 'd-' + n.replace(/\W/g, '') + i;
      b.setAttribute('aria-label', n + ' ' + (i + 1));
      r.append(b);
    });
    return r;
  };
  let A = [];
  if (decorator.tab === 'furn') {
    A = furnitureShown().map(([k, F]) => {
      const n = ownedCount(k);
      const b = createElement('button', null, () => addFurn(k));
      const c = document.createElement('canvas');
      c.width = c.height = 160;
      const key = 'furn' + k;
      if (thumbnailCache[key]) {
        c.getContext('2d').drawImage(thumbnailCache[key], 0, 0);
      } else {
        furnitureThumbnailTools.push([c, k, key]);
      }
      b.append(c, document.createTextNode(F.n));
      b.append(createElement('span', n ? 'In storage: ' + n : F.p ? F.p + ' coins' : 'Free'));
      b.id = 'df-' + k;
      return b;
    });
    A.unshift(shelfPicker());
  }
  if (decorator.tab === 'wall') {
    A = [
      ...chipRow('Wallpaper', WALLPAPERS, h.wall, (k) => {
        h.wall = k;
        redo();
      }),
      sectionHeading('Wall color'),
      sw(
        WALL_COLORS,
        h.wc,
        (c) => {
          h.wc = c;
          redo();
        },
        'Wall color',
      ),
      sectionHeading('Curtains'),
      sw(
        ['#f0915f', '#9b86c9', '#f2b84b', '#e0645c', '#7fae6a', '#5f9fb8', '#f3a9bd', '#fff1dc'],
        h.cu,
        (c) => {
          h.cu = c;
          redo();
        },
        'Curtains',
      ),
    ];
  }
  if (decorator.tab === 'floor') {
    A = chipRow('Flooring', FLOORS, h.floor, (k) => {
      h.floor = k;
      redo();
    });
  }
  A = decorMore(h, A, redo, sw);
  if (decorator.tab === 'size') {
    const p = createElement('p', 'A bigger room means more places to sleep, play and explore.');
    p.className = 'wide';
    A = [sectionHeading('Room size'), p];
    ROOM_SIZES.forEach(([n, , , c], i) => {
      const own = i <= (h.mx || 0);
      const b = createElement(
        'button',
        own ? n : n + ' · ' + c + ' coins',
        () => {
          if (!own) {
            if (i > (h.mx || 0) + 1) {
              return decorNote('Unlock Roomy first');
            }
            if (savedGame.coins < c) {
              return decorNote('Needs ' + (c - savedGame.coins) + ' more coins');
            }
            savedGame.coins -= c;
            h.mx = i;
            sound.yay();
          }
          const old = ROOM_SIZES[h.sz];
          h.sz = i;
          const nw = ROOM_SIZES[i];
          for (const a of h.it) {
            fitToRoom(a, old.slice(1), nw.slice(1));
          }
          redo();
          decorNote(n + ' it is!');
        },
        h.sz === i,
      );
      b.className = 'wide opt';
      b.id = 'd-sz' + i;
      A.push(b);
    });
  }
  L.replaceChildren(...A);
  L.scrollTop = top;
  const D = byId('dSel');
  D.hidden = !decorator.selected;
  if (decorator.selected) {
    byId('dName').textContent = decorator.selected.F.n;
    byId('dCols').replaceChildren(
      ...decorator.selected.F.cols.map((c, i) => {
        const b = createElement(
          'button',
          null,
          () => recolorItem(i),
          !isHexColor(decorator.selected.a[5]) && (decorator.selected.a[4] | 0) === i,
        );
        b.style.background = c;
        b.setAttribute('aria-label', 'Color ' + (i + 1));
        return b;
      }),
      ...itemMore(decorator.selected),
    );
  }
  if (fid && byId(fid)) {
    byId(fid).focus({
      preventScroll: true,
    });
  }
});

export const decorDown = extensible(function () {
  const h = raycaster
    .intersectObjects(
      roomState.items.map((i) => i.o),
      true,
    )
    .map((q) => {
      let o = q.object;
      while (o && !o.userData.it) {
        o = o.parent;
      }
      return o && o.userData.it;
    })
    .filter(Boolean);
  const t = h.find((i) => !i.F.flat) || h[0];
  if (!t) {
    if (decorator.selected) {
      dropItem();
      decorator.selected = null;
      drawSelectionRing();
      drawDecor();
    }
    return false;
  }
  if (t !== decorator.selected) {
    pickItem(t);
  }
  const f = groundPoint();
  decorator.drag = f
    ? {
        x: f.x - t.o.position.x,
        z: f.z - t.o.position.z,
      }
    : {
        x: 0,
        z: 0,
      };
  return true;
});

export const decorMove = extensible(function () {
  if (!decorator.drag || !decorator.selected) {
    return;
  }
  const f = groundPoint();
  if (!f) {
    return;
  }
  const s = (v) => Math.round(v * 10) / 10;
  decorator.selected.o.position.x = clamp(
    s(f.x - decorator.drag.x),
    -roomState.halfWidth,
    roomState.halfWidth,
  );
  decorator.selected.o.position.z = clamp(s(f.z - decorator.drag.z), roomState.backZ, 2.8);
  drawSelectionRing();
});

export function turnItem() {
  if (!decorator.selected) {
    return;
  }
  decorator.selected.o.rotation.y =
    Math.round((decorator.selected.o.rotation.y + Math.PI / 4) / (Math.PI / 4)) * (Math.PI / 4);
  if (decorator.selected.o.rotation.y > 3.15) {
    decorator.selected.o.rotation.y -= Math.PI * 2;
  }
  dropItem();
}
