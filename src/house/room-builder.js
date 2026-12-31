/**
 * Building the room you are in
 */
import * as THREE from 'three';
import { DIG_FINDS, activityProps } from '../activities/home/base-activities.js';
import { hangPainting } from '../activities/home/paw-painting.js';
import { extensible } from '../core/extensible.js';
import { clamp, color, ease, lerp, randomBetween } from '../core/helpers.js';
import { HALF_PI } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { IS_NIGHT, canvasTexture, placeAt, roomGroup, scene, snowMaterials } from '../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { canPlace, storeItemPosition } from './decorating.js';
import { FURNITURE } from './furniture-catalog.js';
import { buildNavGrid } from './pathfinding.js';
import {
  applyRoomMood,
  beams,
  garland,
  hangingDecorations,
  hasValidSize,
  wallArt,
  windowCurtains,
  windowFrame,
  windowPane,
  windowSpots,
} from './room-customizer.js';
import {
  PREVIOUS_ROOM_SIZES,
  ROOMS,
  ROOM_SIZES,
  STARTING_FURNITURE,
  floorTexture,
  roomTextures,
  wallTexture,
} from './room-styles.js';
import { wardrobeModel } from './yard.js';
import { isHexColor } from '../pets/body/body-builder.js';
import { getBlobShadowTexture } from '../pets/pet.js';
import { savedGame } from '../save/game-save.js';
import { localPoint } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { props } from '../state/props.js';
import { roomState } from '../state/room-state.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';

export const roomDressing = new THREE.Group();
export const lampLight = new THREE.PointLight('#ffb866', 0, 7, 1.6);
export const fireLight = new THREE.PointLight('#ff8a3c', 0, 5, 1.7);
export const currentHome = () => savedGame.homes[session.roomKey];

export const defaultHome = (k) => ({
  sz: 0,
  wall: ROOMS[k].wall,
  wc: ROOMS[k].wc,
  floor: ROOMS[k].floor,
  cu: ROOMS[k].cu,
  ...ROOMS[k].extras,
  it: STARTING_FURNITURE[k].map((a) =>
    k === 'living' ? a.slice() : fitToRoom(a.slice(), PREVIOUS_ROOM_SIZES[0], ROOM_SIZES[0].slice(1)),
  ),
});

export /* keep furniture against its wall when the room grows or shrinks */
function fitToRoom(a, o, n) {
  if (FURNITURE[a[0]] && FURNITURE[a[0]].flat) {
    return a;
  }
  a[1] = +((a[1] * n[0]) / o[0]).toFixed(2);
  if (a[2] < -0.6) {
    a[2] = +(a[2] + n[1] - o[1]).toFixed(2);
  }
  return a;
}
/* anything left in an awkward place shuffles to the nearest good one */

export /* anything left in an awkward place shuffles to the nearest good one */
function settle() {
  for (const it of roomState.items) {
    if (!canPlace(it)) {
      continue;
    }
    const x0 = it.o.position.x;
    const z0 = it.o.position.z;
    let ok = false;
    for (let r = 0.3; r < 6 && !ok; r += 0.3) {
      for (let i = 0; i < 16 && !ok; i++) {
        it.o.position.x = clamp(x0 + Math.cos(i * 0.393) * r, -roomState.halfWidth, roomState.halfWidth);
        it.o.position.z = clamp(z0 + Math.sin(i * 0.393) * r, roomState.backZ, 2.6);
        ok = !canPlace(it);
      }
    }
    if (!ok) {
      it.o.position.x = x0;
      it.o.position.z = z0;
    }
    storeItemPosition(it);
  }
}

export let viewTexture;

export const redrawView = () => {
  if (viewTexture) {
    drawView(viewTexture.image.getContext('2d'), 512, 384);
    viewTexture.needsUpdate = true;
  }
};

export const skyView = () => viewTexture || (viewTexture = canvasTexture(512, 384, drawView));

export function drawView(c, w, h) {
  c.globalAlpha = 1;
  {
    const g = c.createLinearGradient(0, 0, 0, h);
    if (IS_NIGHT) {
      g.addColorStop(0, '#26315f');
      g.addColorStop(1, '#6d6aa6');
    } else {
      g.addColorStop(0, '#86c4ec');
      g.addColorStop(1, '#e4f5fb');
    }
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    if (IS_NIGHT) {
      c.fillStyle = '#fff';
      for (let i = 0; i < 50; i++) {
        c.fillRect((i * 97) % w, (i * 61) % 220, 2, 2);
      }
      c.fillStyle = '#fff3c9';
      c.beginPath();
      c.arc(400, 80, 30, 0, 7);
      c.fill();
    } else {
      c.fillStyle = '#ffffffdd';
      for (const [x, y, s] of [
        [110, 90, 1],
        [370, 60, 1.2],
      ]) {
        for (const [a, b, r] of [
          [0, 0, 26],
          [28, -10, 30],
          [58, 0, 24],
        ]) {
          c.beginPath();
          c.arc(x + a * s, y + b * s, r * s, 0, 7);
          c.fill();
        }
      }
    }
    const hill = (k, y, a, p) => {
      c.fillStyle = k;
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        c.lineTo(x, y + Math.sin(x / 90 + p) * a);
      }
      c.lineTo(w, h);
      c.fill();
    };
    hill(
      season.isWinter ? (IS_NIGHT ? '#8f98c9' : '#dcebf5') : ['#b4de96', '#a0cc84', '#d3bd78'][season.index],
      240,
      18,
      0,
    );
    for (const [x, s] of [
      [70, 1],
      [160, 0.7],
      [440, 1.1],
      [330, 0.65],
    ]) {
      c.fillStyle = ['#f3b3c8', '#5f9e57', '#d9813a', '#6f9a8b'][season.index];
      for (let q = 0; q < 3; q++) {
        c.beginPath();
        c.moveTo(x, 170 + q * 26);
        c.lineTo(x - (16 + q * 10) * s, 216 + q * 27);
        c.lineTo(x + (16 + q * 10) * s, 216 + q * 27);
        c.fill();
      }
      if (season.isWinter) {
        c.fillStyle = '#fff';
        c.beginPath();
        c.moveTo(x, 170);
        c.lineTo(x - 14 * s, 206);
        c.lineTo(x + 14 * s, 206);
        c.fill();
      }
    }
    hill(
      season.isWinter ? (IS_NIGHT ? '#b8bfe4' : '#fbfdff') : ['#9bd072', '#7dbb60', '#c2a758'][season.index],
      290,
      12,
      2,
    );
  }
}

export function createWindow(x, z, cu, g0, h = {}) {
  const wh = matte(h.tr || '#fffaf0');
  const W = group(windowPane(h));
  if (!windowFrame(W, h, wh)) {
    for (const [w, h, a, b] of [
      [2.5, 0.12, 0, 0.88],
      [2.5, 0.12, 0, -0.88],
      [0.12, 1.8, -1.19, 0],
      [0.12, 1.8, 1.19, 0],
      [0.06, 1.7, 0, 0],
      [2.3, 0.06, 0, 0.1],
    ]) {
      W.add(roundedBox(w, h, 0.1, 0.02, wh, a, b, 0.04));
    }
  }
  if (h.wn !== 'round') {
    W.add(roundedBox(2.8, 0.09, 0.34, 0.03, wh, 0, -0.96, 0.14));
  }
  if (!windowCurtains(W, h, cu)) {
    const cm = fabric(cu);
    cm.side = 2;
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(0.72, 2.3, 30, 12);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const k = 1 - 0.45 * Math.exp(-((y + 0.35) ** 2) / 0.18);
        p.setZ(i, Math.sin(p.getX(i) * 36) * 0.055 * k);
        p.setX(i, (p.getX(i) - s * 0.36) * k + s * 0.36);
      }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, cm);
      m.position.set(s * 1.42, 0.02, 0.2);
      W.add(m);
      const tb = torus(0.2, 0.022, matte('#fff1dc'), s * 1.6, -0.33, 0.2);
      tb.rotation.x = 1.4;
      W.add(tb);
    }
    const rd = cylinder(0.03, 0.03, 3.7, wood('#a8683b'), 0, 1.2, 0.2);
    rd.rotation.z = HALF_PI;
    W.add(rd, sphere(0.06, wood('#a8683b'), -1.87, 1.2, 0.2), sphere(0.06, wood('#a8683b'), 1.87, 1.2, 0.2));
  }
  placeAt(g0, W, x, 2.42, z + 0.04);
  W.children[0].castShadow = false;
  {
    const sm = new THREE.MeshBasicMaterial({
      color: '#fff',
    });
    for (let i = 0; i < 30; i++) {
      const f = new THREE.Mesh(new THREE.CircleGeometry(randomBetween(0.016, 0.008), 6), sm);
      f.position.set(randomBetween(1.1, -1.1), randomBetween(0.8, -0.8), 0.012);
      f.userData.win = 1;
      W.add(f);
      snowMaterials.push([f, 0.8, randomBetween(0.25, 0.12)]);
    }
  }
  if (!IS_NIGHT) {
    const lt = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.5),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.24,
        color: '#fff0bd',
        depthWrite: false,
        map:
          roomTextures.sun ||
          (roomTextures.sun = canvasTexture(128, 128, (c) => {
            c.filter = 'blur(3px)';
            c.fillStyle = '#000';
            c.fillRect(-9, -9, 150, 150);
            c.fillStyle = '#fff';
            for (const [a, b] of [
              [10, 10],
              [69, 10],
              [10, 70],
              [69, 70],
            ]) {
              c.fillRect(a, b, 49, 48);
            }
          })),
        blending: THREE.AdditiveBlending,
      }),
    );
    lt.rotation.x = -Math.PI / 2;
    lt.rotation.z = 0.3;
    lt.position.set(x + 0.8, 0.014, z + 2.05);
    g0.add(lt);
  }
}

export function buildRoomShell(g, h, w, z, door) {
  const wt = wallTexture(h.wall, h.wc).clone();
  wt.needsUpdate = true;
  wt.repeat.set((2 * w + 0.6) / 2.5, 2);
  const ft = floorTexture(h.floor).clone();
  ft.needsUpdate = true;
  const D = 8.6 - z;
  const k = h.floor === 'carpet' ? 2 : h.floor === 'foam' ? 4.6 : 4.2;
  ft.repeat.set((2 * w + 3) / k, D / k);
  const fm = new THREE.MeshStandardMaterial({
    color: h.ft || '#ffffff',
    map: ft,
    roughness: h.floor === 'carpet' || h.floor === 'foam' ? 1 : 0.42,
    envMapIntensity: h.floor === 'carpet' || h.floor === 'foam' ? 0 : 0.42,
  });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2 * w + 3, D), fm);
  fl.rotation.x = -Math.PI / 2;
  fl.position.z = z + D / 2;
  fl.receiveShadow = true;
  g.add(fl);
  const wm = matte('#fff', {
    map: wt,
  });
  const wh = matte(h.tr || '#fffaf0');
  const lo = matte(h.wp || h.tr || '#fffaf0');
  const nop = h.ws === 'none';
  const bk = new THREE.Mesh(new THREE.PlaneGeometry(2 * w + 0.6, 5), wm);
  bk.position.set(0, 2.5, z);
  bk.receiveShadow = true;
  g.add(bk);
  for (const s of [-1, 1]) {
    const t2 = wt.clone();
    t2.needsUpdate = true;
    t2.repeat.set(4, 2);
    const sd = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 5),
      matte('#efe3d2', {
        map: t2,
      }),
    );
    sd.position.set(s * w, 2.5, z + 5);
    sd.rotation.y = (-s * Math.PI) / 2;
    sd.receiveShadow = true;
    g.add(sd);
    if (door && s > 0) {
      for (const [a, b] of [
        [z, 1.02 - z],
        [2.42, 8],
      ]) {
        const q = nop
          ? roundedBox(0.08, 0.16, b, 0.02, wh, s * w - 0.03, 0.08, a + b / 2)
          : roundedBox(0.08, 0.95, b, 0.02, lo, s * w - 0.03, 0.47, a + b / 2);
        g.add(q);
      }
    } else {
      g.add(
        nop
          ? roundedBox(0.08, 0.16, 10, 0.02, wh, s * w - s * 0.03, 0.08, z + 5)
          : roundedBox(0.08, 0.95, 10, 0.02, lo, s * w - s * 0.03, 0.47, z + 5),
      );
    }
  }
  if (!nop) {
    g.add(
      roundedBox(2 * w, 0.95, 0.08, 0.02, lo, 0, 0.47, z + 0.02),
      roundedBox(2 * w, 0.09, 0.16, 0.03, wh, 0, 0.97, z + 0.06),
    );
  }
  g.add(
    roundedBox(2 * w, 0.16, 0.14, 0.03, wh, 0, 0.08, z + 0.06),
    roundedBox(2 * w, 0.2, 0.2, 0.05, wh, 0, 4.55, z + 0.06),
  );
  const pn = matte(
    '#' +
      color(h.wp || h.tr || '#fffaf0')
        .lerp(color('#a98a5a'), 0.22)
        .getHexString(),
  );
  if (h.ws === 'tile') {
    for (let x = -w + 0.18; x < w; x += 0.36) {
      for (let y = 0; y < 2; y++) {
        g.add(roundedBox(0.02, 0.4, 0.02, 0.005, pn, x + (y ? 0.18 : 0), 0.3 + y * 0.42, z + 0.065));
      }
    }
    g.add(roundedBox(2 * w, 0.02, 0.02, 0.005, pn, 0, 0.51, z + 0.065));
  } else if (!nop && h.ws !== 'plain') {
    for (let x = -w + 0.4; x < w; x += 0.73) {
      g.add(roundedBox(0.03, 0.72, 0.02, 0.008, pn, x, 0.53, z + 0.07));
    }
  }
  if (door) {
    const dk = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 2.35),
      new THREE.MeshBasicMaterial({
        color: IS_NIGHT ? '#6b4a3a' : '#c99b6d',
      }),
    );
    dk.position.set(w - 0.02, 1.17, 1.72);
    dk.rotation.y = -Math.PI / 2;
    const fr = wood('#fff3e0');
    g.add(
      dk,
      roundedBox(0.14, 2.45, 0.12, 0.03, fr, w - 0.05, 1.22, 1.04),
      roundedBox(0.14, 2.45, 0.12, 0.03, fr, w - 0.05, 1.22, 2.4),
      roundedBox(0.16, 0.14, 1.5, 0.03, fr, w - 0.05, 2.45, 1.72),
    );
  }
}

export const flatten = (g) =>
  g.traverse((o) => {
    if (o.geometry) {
      o.geometry.dispose();
    }
  });

export function contact(w, d) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.32, d * 1.4),
    new THREE.MeshBasicMaterial({
      map: getBlobShadowTexture(),
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      color: '#3a1f10',
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  m.castShadow = null;
  return m;
}

export function createFurnitureItem(a) {
  let F = FURNITURE[a[0]];
  let o = F.mk(isHexColor(a[5]) ? a[5] : F.cols[a[4] | 0] || F.cols[0]);
  o.traverse((m) => {
    if (m.isMesh) {
      const t = m.material.transparent;
      m.castShadow = !t;
      m.receiveShadow = true;
    }
  });
  if (!F.flat) {
    o.add(contact(F.w, F.d));
  }
  const sz = (hasValidSize(F) && +a[6]) || 1;
  if (sz !== 1) {
    const i = o;
    const w = new THREE.Group();
    i.scale.setScalar(sz);
    w.add(i);
    w.userData = i.userData;
    o = w;
    F = {
      ...F,
      w: F.w * sz,
      d: F.d * sz,
      h: F.h && F.h * sz,
      sp: F.sp && F.sp.map((q) => q.map((v) => v * sz)),
    };
  }
  o.position.set(a[1], F.flat ? 0.018 : 0, a[2]);
  o.rotation.y = a[3];
  const it = {
    k: a[0],
    a,
    o,
    F,
  };
  o.userData.it = it;
  return it;
}

export const buildRoom = extensible(function () {
  for (let i = snowMaterials.length; i--;) {
    if (snowMaterials[i][0].userData.win) {
      snowMaterials.splice(i, 1);
    }
  }
  if (activityProps.shelf) {
    roomGroup.remove(activityProps.shelf);
  }
  flatten(roomGroup);
  roomGroup.clear();
  roomState.items = [];
  const h = currentHome();
  const sz = ROOM_SIZES[h.sz] || ROOM_SIZES[0];
  roomState.halfWidth = sz[1];
  roomState.backZ = sz[2];
  buildRoomShell(roomGroup, h, roomState.halfWidth, roomState.backZ, true);
  for (const x of windowSpots(h)) {
    createWindow(x, roomState.backZ, h.cu, roomGroup, h);
  }
  h.it = h.it.filter((a) => FURNITURE[a[0]]);
  let ry = 0;
  for (const a of h.it) {
    const it = createFurnitureItem(a);
    if (it.F.flat) {
      it.o.position.y += ry += 0.003;
    }
    roomState.items.push(it);
    roomGroup.add(it.o);
  }
  if (session.roomKey === 'living') {
    activityProps.shelf = activityProps.shelf || createTreasures();
    activityProps.shelf.position.set(h.sz ? 0 : 1.72, 1.92, roomState.backZ + 0.18);
    roomGroup.add(activityProps.shelf);
    activityProps.pic = createPicture(h.sz ? 0 : 1.75, 2.82, 0.62, 0.76, '#fbdcd5', '#d9705f');
    if (savedGame.art.length) {
      hangPainting();
    }
    wallArt(h, true);
  } else {
    wallArt(h, false);
  }
  garland(h);
  beams(h);
  hangingDecorations(h);
  settle();
  updateRoomLights();
  buildNavGrid();
});

export function createPicture(x, y, w, h, c0, c1) {
  const t =
    roomTextures['p' + c0] ||
    (roomTextures['p' + c0] = canvasTexture(128, 128, (c) => {
      c.fillStyle = c0;
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = c1;
      c.beginPath();
      c.ellipse(64, 80, 26, 20, 0, 0, 7);
      c.fill();
      for (const [a, b] of [
        [30, 58],
        [50, 38],
        [78, 38],
        [98, 58],
      ]) {
        c.beginPath();
        c.ellipse(a, b, 10, 13, 0, 0, 7);
        c.fill();
      }
    }));
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    matte('#fff', {
      map: t,
    }),
  );
  m.position.z = 0.035;
  placeAt(
    roomGroup,
    group(roundedBox(w + 0.1, h + 0.1, 0.06, 0.02, wood('#c98d58')), m),
    x,
    y,
    roomState.backZ + 0.06,
  );
  return m;
}

export function createTreasures() {
  const sh = group(roundedBox(1.15, 0.06, 0.24, 0.02, wood('#c98d58')));
  props.buriedFinds = [];
  DIG_FINDS.forEach((f, i) => {
    const o = f[1]();
    o.scale.setScalar(1.05);
    o.position.set(-0.49 + i * 0.14, 0.13, 0.03);
    o.visible = savedGame.finds.includes(i);
    o.traverse((m) => {
      m.castShadow = true;
    });
    sh.add(o);
    props.buriedFinds.push(o);
  });
  return sh;
}

export function updateRoomLights() {
  applyRoomMood();
  const L = roomState.items.find((i) => i.o.userData.light);
  const f = roomState.items.find((i) => i.o.userData.glow);
  lampLight.intensity = session.place !== 'yard' && IS_NIGHT && L ? 11 : 0;
  if (L) {
    lampLight.position.set(L.o.position.x, 1.8, L.o.position.z + 0.35);
  }
  fireLight.userData.on = session.place !== 'yard' && !!f;
  if (f) {
    const [x, z] = localPoint(f.o, 0, 0.9);
    fireLight.position.set(x, 0.55, z);
  }
}

export function createDressing() {
  const h = {
    wall: 'stripe',
    wc: '#fbe3b9',
    floor: 'oak',
    cu: '#f0915f',
  };
  buildRoomShell(roomDressing, h, 5.2, -2.6, false);
  createWindow(-0.6, -2.6, h.cu, roomDressing);
  const w = wardrobeModel(wood('#c98d58'), wood('#b57743'));
  placeAt(roomDressing, w, 3.15, 0, -2.02, -0.16);
  const r = FURNITURE.rug.mk('#6fb3bd');
  placeAt(roomDressing, r, 0.9, 0.018, 0.5);
  const p = FURNITURE.plant.mk('#e27f5b');
  placeAt(roomDressing, p, 0.85, 0, -2.1);
  roomDressing.visible = false;
}
/* furniture that moves by itself */

export /* furniture that moves by itself */
const updateHome = extensible(function (dt) {
  if (session.place === 'yard') {
    fireLight.intensity = 0;
    return;
  }
  fireLight.intensity = fireLight.userData.on
    ? 5.5 + Math.sin(clock.now * 9) * 0.8 + Math.sin(clock.now * 23) * 0.5
    : 0;
  for (const it of roomState.items) {
    const u = it.o.userData;
    if (u.fire) {
      u.fire.children.forEach((f, i) => {
        f.scale.set(
          1 + 0.1 * Math.sin(clock.now * 11 + i),
          0.8 + 0.3 * Math.abs(Math.sin(clock.now * (6 + i) + i * 2)),
          1,
        );
      });
    }
    if (u.fish) {
      for (const f of u.fish) {
        const o = f.userData.o;
        const t = clock.now * (0.35 + o * 0.08) + o * 2;
        f.position.set(
          Math.sin(t) * 0.46,
          0.76 + o * 0.085 + Math.sin(clock.now * 1.3 + o) * 0.03,
          Math.sin(t * 1.7) * 0.11,
        );
        f.rotation.y = lerp(f.rotation.y, Math.cos(t) > 0 ? 0 : Math.PI, ease(5, dt));
        f.userData.tf.rotation.y = Math.sin(clock.now * (8 + o) + o) * 0.55;
      }
    }
    if (u.disc && u.spin > clock.now) {
      u.disc.rotation.y += dt * 3.4;
    }
    if (u.pend) {
      u.pend.rotation.z = Math.sin(clock.now * 2.6) * 0.17;
    }
    if (u.sway) {
      if (u.nib > clock.now) {
        it.o.rotation.z = Math.sin(clock.now * 22) * 0.03;
      } else {
        it.o.rotation.z = 0;
      }
    }
    if (u.jet) {
      u.jet.scale.x = 1 + Math.sin(clock.now * 20) * 0.12;
    }
    if (u.wheel) {
      u.wv = lerp(u.wv || 0, u.run > clock.now ? 2.5 : 0, ease(2.5, dt));
      u.wheel.rotation.z += u.wv * dt * (u.dir || 1);
    }
    if (u.balls && u.stir > clock.now) {
      for (const b of u.balls) {
        b.position.y = b.userData.y + Math.abs(Math.sin(clock.now * 9 + b.userData.y * 300)) * 0.12;
      }
    }
  }
});

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  scene.add(roomDressing);
  scene.add(lampLight, fireLight);
}
