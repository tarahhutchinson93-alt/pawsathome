/**
 * More for the house. Every one of them does something
 */
import * as THREE from 'three';
import { DIG_FINDS } from '../activities/home/base-activities.js';
import { byId, color, pick, randomBetween, vec3 } from '../core/helpers.js';
import { HALF_PI, chance, seconds } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { camera3d, scene } from '../engine/renderer.js';
import {
  cylinder,
  extrude,
  group,
  heartShape,
  roundedBox,
  sphere,
  starShape,
  torus,
} from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { changeNeed } from '../game/session.js';
import { climbWall } from './climb-wall.js';
import { cuddleBigBear } from './cuddle-big-bear.js';
import { diveInLaundry } from './dive-in-laundry.js';
import { FURNITURE, furnitureLegs } from './furniture-catalog.js';
import { lookInMirror } from './look-in-mirror.js';
import { ACTIONS_BY_ITEM, DEFAULT_ACTION_LABELS, action } from './object-actions.js';
import { blocked, navGrid } from './pathfinding.js';
import { pawAtToy } from './paw-at-toy.js';
import { playInPaperBag } from './play-in-paper-bag.js';
import { pressTalkButtons } from './press-talk-buttons.js';
import { rideVacuum } from './ride-vacuum.js';
import { signOnFurniture } from './sign-on-furniture.js';
import { solvePuzzleFeeder } from './solve-puzzle-feeder.js';
import { currentPlaceKey, visitPlace } from './travel.js';
import { useBalanceBoard } from './use-balance-board.js';
import { useBubbleMachine } from './use-bubble-machine.js';
import { useSnuffleMat } from './use-snuffle-mat.js';
import { watchTelevision } from './watch-television.js';
import {
  FURNITURE_USES,
  angleTo,
  approach,
  climbOff,
  climbOn,
  playSolo,
  setStatus,
  slumber,
  toyMesh,
} from '../pets/behavior/furniture-use.js';
import { cueTray } from '../pets/care/cues.js';
import { holdPose, localPoint, stopPetScript, untilStill, walkTo } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { graphics } from '../state/graphics.js';
import { session } from '../state/session.js';
import { taps } from '../state/taps.js';
import { createElement } from '../ui/hud.js';
import { drawTray, setMenu } from '../ui/toolbar.js';
import { bowModel } from '../wardrobe/base-items.js';
import { glossy } from '../wardrobe/party-items.js';

export /* the mirror really reflects, but only while someone is looking into it */
let mirrorTarget = null;

export const mirrorMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: {
      t: {
        value: null,
      },
      m: {
        value: new THREE.Matrix4(),
      },
      on: {
        value: 0,
      },
    },
    vertexShader:
      'uniform mat4 m;varying vec4 q;varying vec2 u;void main(){u=uv;q=m*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform sampler2D t;uniform float on;varying vec4 q;varying vec2 u;void main(){vec3 a=mix(vec3(.62,.74,.8),vec3(.85,.93,.96),smoothstep(.2,1.4,u.x+u.y));vec3 b=texture2DProj(t,q).rgb*.94+vec3(.012,.016,.02);gl_FragColor=vec4(mix(a,b,on),1.);\n#include <colorspace_fragment>\n}',
  });

export const mirrorCamera = new THREE.PerspectiveCamera();

export function renderMirror(o) {
  const G = o;
  const n = vec3(0, 0, 1);
  const pw = vec3(0, 0, 0);
  const c = vec3(0, 0, 0);
  const v = vec3(0, 0, 0);
  G.updateWorldMatrix(true, false);
  pw.setFromMatrixPosition(G.matrixWorld);
  const rot = new THREE.Matrix4().extractRotation(G.matrixWorld);
  n.applyMatrix4(rot);
  camera3d.updateMatrixWorld();
  c.setFromMatrixPosition(camera3d.matrixWorld);
  v.subVectors(pw, c);
  if (v.dot(n) > 0) {
    return false;
  }
  v.reflect(n).negate().add(pw);
  const cr = new THREE.Matrix4().extractRotation(camera3d.matrixWorld);
  const lk = vec3(0, 0, -1).applyMatrix4(cr).add(c);
  const tg = pw.clone().sub(lk).reflect(n).negate().add(pw);
  mirrorCamera.position.copy(v);
  mirrorCamera.up.set(0, 1, 0).applyMatrix4(cr).reflect(n);
  mirrorCamera.lookAt(tg);
  mirrorCamera.far = camera3d.far;
  mirrorCamera.near = camera3d.near;
  mirrorCamera.updateMatrixWorld();
  mirrorCamera.projectionMatrix.copy(camera3d.projectionMatrix);
  const M = G.material.uniforms.m.value;
  M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  M.multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse).multiply(G.matrixWorld);
  const pl = new THREE.Plane()
    .setFromNormalAndCoplanarPoint(n, pw)
    .applyMatrix4(mirrorCamera.matrixWorldInverse);
  const cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
  const P = mirrorCamera.projectionMatrix;
  const e = P.elements;
  const q = new THREE.Vector4(
    (Math.sign(cp.x) + e[8]) / e[0],
    (Math.sign(cp.y) + e[9]) / e[5],
    -1,
    (1 + e[10]) / e[14],
  );
  cp.multiplyScalar(2 / cp.dot(q));
  e[2] = cp.x;
  e[6] = cp.y;
  e[10] = cp.z + 1 - 0.003;
  e[14] = cp.w;
  mirrorTarget =
    mirrorTarget ||
    new THREE.WebGLRenderTarget(512, 512, {
      type: THREE.HalfFloatType,
    });
  G.visible = false;
  const su = graphics.renderer.shadowMap.autoUpdate;
  graphics.renderer.shadowMap.autoUpdate = false;
  try {
    graphics.renderer.setRenderTarget(mirrorTarget);
    graphics.renderer.clear();
    graphics.renderer.render(scene, mirrorCamera);
  } finally {
    graphics.renderer.setRenderTarget(null);
    graphics.renderer.shadowMap.autoUpdate = su;
    G.visible = true;
  }
  G.material.uniforms.t.value = mirrorTarget.texture;
  return true;
}

export const isSoftSurface = (k) =>
  [
    'sofa',
    'chair',
    'bed',
    'bigbed',
    'cushion',
    'tent',
    'laundry',
    'hammock',
    'bear',
    'perch',
    'steps',
  ].includes(k);

export const pointBehindItem = (p, it, x, z) => {
  const F = it.F;
  const ok = (q) =>
    !blocked(...q) &&
    q[1] > navGrid.b.z0 - 0.05 &&
    q[0] > navGrid.b.x0 - 0.05 &&
    q[0] < navGrid.b.x1 + 0.05 &&
    q[1] < navGrid.b.z1 + 0.05;
  const sx = F.w / 2 + z - F.d / 2;
  const L = [
    localPoint(it.o, x, -z),
    ...(p.pos.x < it.o.position.x ? [-1, 1] : [1, -1]).map((k) => localPoint(it.o, k * sx, 0.04)),
  ];
  const t = L.find(ok) || approach(it, [x, z]);
  walkTo(p, t[0], t[1]);
  return untilStill(p);
};

export const angleToPoint = (p, it) => angleTo(p, it.o.position);

export const standInFrontOf = (p, it, x, z) => {
  const q = approach(it, x != null ? [x, z] : undefined);
  walkTo(p, q[0], q[1]);
  return untilStill(p);
};

export const worldPoint = (it, y = 0.5) => vec3(it.o.position.x, y, it.o.position.z);

export const pokeItem = (it, a = 1) => {
  it.wob = Math.min(1.4, (it.wob || 0) + a);
  it.wt = 0;
};

export const isStillUsing = (p) => p === session.selectedPet && p.loc === currentPlaceKey();
export const TV_BIRDS = [
  [0.2, 0.5, '#e0564c'],
  [0.6, 0.35, '#5fa9d8'],
  [0.85, 0.62, '#f6c544'],
];

export function drawTelevision(u, t, on) {
  const x = u.c;
  const g = x.createLinearGradient(0, 0, 0, 160);
  if (!on) {
    x.fillStyle = '#23212b';
    x.fillRect(0, 0, 256, 160);
    x.fillStyle = '#ffffff14';
    x.beginPath();
    x.moveTo(30, 0);
    x.lineTo(100, 0);
    x.lineTo(40, 160);
    x.lineTo(-20, 160);
    x.fill();
    u.t.needsUpdate = true;
    return;
  }
  g.addColorStop(0, '#9fdcf6');
  g.addColorStop(1, '#e6f7e8');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 160);
  x.fillStyle = '#8cc47a';
  x.fillRect(0, 128, 256, 32);
  x.fillStyle = '#8a5a36';
  x.fillRect(20, 84, 216, 5);
  TV_BIRDS.forEach(([a, b, c], i) => {
    const h = Math.max(0, Math.sin(t * 2.3 + i * 2));
    const px = (((a * 256 + Math.sin(t * 0.5 + i * 3) * 50) % 256) + 256) % 256;
    const py = 76 - h * 34;
    const f = Math.cos(t * 0.5 + i * 3) > 0 ? 1 : -1;
    x.save();
    x.translate(px, py);
    x.scale(f, 1);
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(0, 0, 13, 10, 0, 0, 7);
    x.fill();
    x.beginPath();
    x.arc(9, -8, 7, 0, 7);
    x.fill();
    x.beginPath();
    x.moveTo(-10, 0);
    x.lineTo(-24, -4);
    x.lineTo(-22, 5);
    x.fill();
    x.fillStyle = '#f0a63c';
    x.beginPath();
    x.moveTo(15, -9);
    x.lineTo(22, -7);
    x.lineTo(15, -5);
    x.fill();
    x.fillStyle = '#2b2320';
    x.beginPath();
    x.arc(11, -10, 1.7, 0, 7);
    x.fill();
    x.fillStyle = '#ffffff66';
    x.beginPath();
    x.ellipse(-2, h > 0.1 ? -6 : 1, 8, h > 0.1 ? 9 * Math.abs(Math.sin(t * 22)) : 5, 0, 0, 7);
    x.fill();
    x.restore();
  });
  u.t.needsUpdate = true;
}

export const TV_SONG = [0, 0, 4, 4, 5, 5, 4, 2, 2, 1, 1, 3, 1, 0];

export const TV_CHANNELS = [523, 587, 659, 698, 784, 880, 988, 1047];

/** Runs once at start-up, in the order listed in app/features.js. */
const moreFurniture = {
  mirror: {
    n: 'Tall mirror',
    p: 30,
    w: 0.95,
    d: 0.5,
    use: 'mirror',
    like: [3.5, 4],
    cols: ['#c98d58', '#f3e3cc', '#d9b25a'],
    mk(c) {
      const k = wood(c);
      const g = group(
        roundedBox(0.86, 1.62, 0.07, 0.035, k, 0, 0.9, 0),
        roundedBox(0.72, 1.48, 0.02, 0.01, matte('#cfdde4'), 0, 0.9, 0.03),
      );
      {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.46), mirrorMaterial());
        m.position.set(0, 0.9, 0.043);
        g.add(m);
        g.userData.glass = m;
      }
      for (const [x, y, l, a] of [
        [-0.16, 1.18, 0.5, 0.7],
        [0.02, 1.02, 0.34, 0.7],
      ]) {
        const s = roundedBox(
          0.03,
          l,
          0.004,
          0.001,
          new THREE.MeshBasicMaterial({
            color: '#fff',
            transparent: true,
            opacity: 0.5,
          }),
          x,
          y,
          0.05,
        );
        s.rotation.z = -a;
        g.add(s);
      }
      for (const s of [-1, 1]) {
        const f = roundedBox(0.08, 0.07, 0.44, 0.02, k, s * 0.33, 0.035, 0.0);
        g.add(f);
      }
      const h = extrude(heartShape(0.08), 0.015, k);
      h.position.set(0, 1.79, -0.01);
      g.add(h);
      return g;
    },
  },
  telly: {
    n: 'Pet television',
    p: 70,
    w: 1.35,
    d: 0.6,
    use: 'telly',
    like: [3.5, 8],
    cols: ['#c98d58', '#f3e3cc', '#5f6f94'],
    mk(c) {
      const k = wood(c);
      const g = furnitureLegs(
        group(roundedBox(1.2, 0.42, 0.46, 0.05, k, 0, 0.42, 0)),
        0.46,
        0.15,
        0.24,
        wood('#8a5530'),
        0.03,
      );
      const cv2 = document.createElement('canvas');
      cv2.width = 256;
      cv2.height = 160;
      const t = new THREE.CanvasTexture(cv2);
      t.colorSpace = THREE.SRGBColorSpace;
      g.add(roundedBox(1.1, 0.74, 0.12, 0.05, matte('#33303f'), 0, 1.05, -0.02));
      const s = new THREE.Mesh(
        new THREE.PlaneGeometry(0.98, 0.62),
        new THREE.MeshBasicMaterial({
          map: t,
        }),
      );
      s.position.set(0, 1.05, 0.046);
      g.add(s);
      for (const x of [-1, 1]) {
        const a = cylinder(0.008, 0.008, 0.34, matte('#d5dbe2'), x * 0.1, 1.56, -0.02, 6);
        a.rotation.z = -x * 0.45;
        g.add(a);
      }
      g.userData.tv = {
        c: cv2.getContext('2d'),
        t,
        on: 0,
      };
      drawTelevision(g.userData.tv, 0, false);
      return g;
    },
  },
  vac: {
    n: 'Robot vacuum',
    p: 80,
    w: 0.8,
    d: 0.8,
    use: 'vac',
    like: [4, 7],
    cols: ['#f4f1ec', '#5a5663', '#f29ab0'],
    mk(c) {
      const g = group(roundedBox(0.5, 0.16, 0.1, 0.03, matte('#5a5663'), 0, 0.08, -0.33));
      const v = group(
        cylinder(0.29, 0.31, 0.1, glossy(c, 0.35), 0, 0.075, 0, 36),
        cylinder(0.13, 0.13, 0.012, matte('#8fc7f0'), 0, 0.13, 0, 28),
        cylinder(0.3, 0.3, 0.02, matte('#33303f'), 0, 0.03, 0, 36),
        sphere(
          0.016,
          new THREE.MeshBasicMaterial({
            color: '#7fe8a0',
          }),
          0,
          0.13,
          0.21,
          1,
          0.5,
          1,
          8,
        ),
      );
      for (const s of [-1, 1]) {
        v.add(sphere(0.024, matte('#2b2320'), s * 0.07, 0.139, 0.1, 1, 0.3, 1.2, 8));
      }
      g.add(v);
      g.userData.vac = v;
      return g;
    },
  },
  piano2: {
    n: 'Paw piano',
    p: 55,
    w: 1.5,
    d: 0.75,
    use: 'paws',
    like: [4, 4.5],
    cols: ['#c9374f', '#4a6fb0', '#5a3a2a'],
    mk(c) {
      const k = matte(c);
      const g = group(
        roundedBox(1.36, 0.5, 0.22, 0.04, k, 0, 0.42, -0.2),
        roundedBox(1.36, 0.12, 0.5, 0.03, k, 0, 0.13, 0.05),
        roundedBox(1.42, 0.05, 0.28, 0.02, k, 0, 0.69, -0.2),
      );
      const ks = [];
      for (let i = 0; i < 8; i++) {
        const b = roundedBox(0.155, 0.045, 0.34, 0.01, matte('#fffaf0'), -0.56 + i * 0.16, 0.21, 0.08);
        g.add(b);
        ks.push(b);
      }
      for (const i of [0, 1, 3, 4, 5]) {
        g.add(roundedBox(0.075, 0.05, 0.18, 0.01, matte('#33303f'), -0.48 + i * 0.16, 0.24, 0.0));
      }
      g.userData.keys = ks;
      return g;
    },
  },
  talk: {
    n: 'Talking buttons',
    p: 60,
    w: 1.25,
    d: 0.75,
    use: 'talkb',
    like: [5, 4],
    cols: ['#f3e3cc', '#8fcfc4', '#f7c9b8'],
    mk(c) {
      const g = group(roundedBox(1.15, 0.05, 0.64, 0.02, fabric(c), 0, 0.028, 0));
      const bs = [];
      ['#f27a9b', '#f0a63c', '#5fa9d8', '#7fbf5a'].forEach((q, i) => {
        const b = group(
          cylinder(0.115, 0.125, 0.03, matte('#fffaf0'), 0, 0.015, 0, 26),
          cylinder(0.095, 0.1, 0.05, matte(q), 0, 0.045, 0, 26),
        );
        b.position.set(-0.4 + i * 0.267, 0.05, 0.02);
        g.add(b);
        bs.push(b);
      });
      for (const [i, f] of [
        [0, () => extrude(heartShape(0.035), 0.004, matte('#fff'))],
        [
          1,
          () => {
            const o = DIG_FINDS[0][1]();
            o.scale.setScalar(0.45);
            return o;
          },
        ],
        [2, () => extrude(starShape(0.042), 0.004, matte('#fff'))],
        [3, () => sphere(0.032, matte('#e0564c'), 0, 0, 0, 1, 1, 0.4, 12)],
      ]) {
        const o = f();
        o.rotation.x = -HALF_PI;
        o.position.y = 0.074;
        bs[i].children[1].parent.add(o);
      }
      g.userData.bt = bs;
      return g;
    },
  },
  snuffle: {
    n: 'Snuffle mat',
    p: 20,
    w: 1.25,
    d: 1.05,
    use: 'snuf',
    like: [8, 4.5],
    cols: ['#7fae6a', '#b9a3d6', '#ef9f86'],
    mk(c) {
      const g = group(roundedBox(1.15, 0.03, 0.95, 0.012, fabric(c), 0, 0.017, 0));
      const L = [
        c,
        '#' + color(c).lerp(color('#fff'), 0.35).getHexString(),
        '#' + color(c).lerp(color('#3a1c08'), 0.2).getHexString(),
        '#f6c86a',
      ].map((q) => fabric(q));
      const t = [];
      for (let i = 0; i < 54; i++) {
        const o = sphere(
          0.06,
          L[(i * 7) % 4],
          -0.48 + (i % 9) * 0.12 + (((i * 5) % 3) - 1) * 0.014,
          0.06,
          -0.38 + ((i / 9) | 0) * 0.152,
          0.55,
          1.15,
          0.3,
          8,
        );
        o.rotation.set((((i * 13) % 7) - 3) * 0.13, i * 1.3, (((i * 11) % 7) - 3) * 0.14);
        g.add(o);
        t.push(o);
      }
      g.userData.tuft = t;
      return g;
    },
  },
  puzzle: {
    n: 'Treat puzzle',
    p: 35,
    w: 0.95,
    d: 0.95,
    use: 'puzz',
    like: [6, 6],
    cols: ['#5fa9d8', '#f27a9b', '#7fbf5a'],
    mk(c) {
      const g = group(
        cylinder(0.42, 0.44, 0.08, matte(c), 0, 0.04, 0, 36),
        cylinder(0.3, 0.3, 0.02, matte('#fffaf0'), 0, 0.085, 0, 36),
      );
      const l = [];
      for (let i = 0; i < 5; i++) {
        const a = i * 1.2566;
        const b = group(
          cylinder(
            0.075,
            0.075,
            0.035,
            matte(['#f6c544', '#e0564c', '#7fbf5a', '#8e6fc9', '#f0a63c'][i]),
            0,
            0.02,
            0,
            20,
          ),
          sphere(0.02, matte('#fffaf0'), 0, 0.045, 0, 1, 1, 1, 8),
        );
        b.position.set(Math.cos(a) * 0.2, 0.09, Math.sin(a) * 0.2);
        g.add(
          b,
          cylinder(0.022, 0.026, 0.02, matte('#a5673c'), Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2, 10),
        );
        l.push(b);
      }
      g.userData.lids = l;
      return g;
    },
  },
  bubbler: {
    n: 'Bubble machine',
    p: 40,
    w: 0.65,
    d: 0.6,
    use: 'bubm',
    like: [7, 6],
    cols: ['#8fc7f0', '#f29ab0', '#c9b6f0'],
    mk(c) {
      const g = group(
        roundedBox(0.46, 0.38, 0.4, 0.08, matte(c), 0, 0.24, 0),
        cylinder(0.14, 0.17, 0.12, matte('#fffaf0'), 0, 0.27, 0.22, 24),
        cylinder(0.05, 0.05, 0.1, matte('#fffaf0'), 0, 0.47, 0, 14),
      );
      g.children[1].rotation.x = HALF_PI;
      const w = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const r = torus(
          0.026,
          0.006,
          matte('#f6c544'),
          Math.cos(i * 1.047) * 0.085,
          Math.sin(i * 1.047) * 0.085,
          0,
        );
        w.add(r);
      }
      w.position.set(0, 0.27, 0.29);
      g.add(w);
      for (const s of [-1, 1]) {
        g.add(sphere(0.03, matte('#2b2320'), s * 0.1, 0.37, 0.195, 1, 1, 0.5, 10));
      }
      g.userData.fan = w;
      return g;
    },
  },
  launcher: {
    n: 'Ball launcher',
    p: 65,
    w: 0.75,
    d: 0.75,
    use: 'laun',
    like: [8, 4],
    cols: ['#f0803c', '#5fa9d8', '#7fbf5a'],
    mk(c) {
      const g = group(
        cylinder(0.2, 0.3, 0.34, matte(c), 0, 0.18, 0, 28),
        cylinder(0.26, 0.17, 0.16, matte('#fffaf0'), 0, 0.42, -0.04, 28),
        cylinder(0.09, 0.11, 0.26, matte('#5a5663'), 0, 0.26, 0.24, 18),
      );
      g.children[2].rotation.x = 1.05;
      const b = sphere(0.075, matte('#d8e85a'), 0, 0.5, -0.04);
      g.add(b);
      g.userData.lb = b;
      return g;
    },
  },
  laundry: {
    n: 'Warm laundry basket',
    p: 25,
    w: 1.35,
    d: 1.1,
    use: 'rest',
    h: 0.22,
    sp: [[0, 0]],
    like: [5, 9],
    cols: ['#fffaf0', '#8fc7f0', '#f7c9b8'],
    mk(c) {
      const m = matte(c);
      const g = group(roundedBox(1.12, 0.08, 0.88, 0.03, m, 0, 0.05, 0));
      for (const [w, d, x, z] of [
        [1.18, 0.06, 0, 0.44],
        [1.18, 0.06, 0, -0.44],
        [0.06, 0.86, 0.58, 0],
        [0.06, 0.86, -0.58, 0],
      ]) {
        g.add(roundedBox(w, 0.07, d + 0.02, 0.025, m, x, 0.42, z));
        for (let i = 0; i < 7; i++) {
          const t = i / 6 - 0.5;
          g.add(
            roundedBox(
              0.035,
              0.36,
              0.035,
              0.01,
              m,
              x + (w > 0.5 ? t * 1.08 : 0),
              0.23,
              z + (w > 0.5 ? 0 : t * 0.78),
            ),
          );
        }
      }
      ['#f7c9b8', '#8fc7f0', '#fffaf0', '#f6d98a', '#b9d8b0'].forEach((q, i) => {
        const o = roundedBox(
          0.62,
          0.13,
          0.5,
          0.06,
          fabric(q),
          (i % 2 ? 0.22 : -0.22) * (i < 4 ? 1 : 0),
          0.13 + (i > 2 ? 0.04 : 0),
          (i < 2 ? 0.16 : -0.16) * (i < 4 ? 1 : 0),
        );
        o.rotation.y = i * 1.1;
        g.add(o);
      });
      const s = toyMesh('sock');
      s.position.set(0.6, 0.45, 0.12);
      s.rotation.z = 0.5;
      g.add(s);
      return g;
    },
  },
  hammock: {
    n: 'Pet hammock',
    p: 45,
    w: 1.55,
    d: 1.05,
    use: 'swing',
    h: 0.42,
    sp: [[0, 0]],
    like: [4, 8],
    cols: ['#ef9f86', '#8fb7c9', '#f2b84b'],
    mk(c) {
      const k = wood('#c98d58');
      const g = new THREE.Group();
      for (const s of [-1, 1]) {
        for (const z of [-1, 1]) {
          const l = cylinder(0.03, 0.035, 0.86, k, s * 0.7, 0.42, z * 0.22, 10);
          l.rotation.x = z * 0.5;
          g.add(l);
        }
        g.add(cylinder(0.028, 0.028, 0.92, k, s * 0.7, 0.05, 0, 10));
        g.children[g.children.length - 1].rotation.x = HALF_PI;
      }
      const b = cylinder(0.03, 0.03, 1.44, k, 0, 0.79, 0, 10);
      b.rotation.z = HALF_PI;
      g.add(b);
      const h = new THREE.Group();
      const m = fabric(c);
      const pg = new THREE.PlaneGeometry(1.2, 0.86, 16, 8);
      const P = pg.attributes.position;
      m.side = 2;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i);
        const y = P.getY(i);
        P.setXYZ(i, x, -0.39 + Math.abs(x / 0.6) ** 2.2 * 0.22 + Math.abs(y / 0.43) ** 2 * 0.06, y);
      }
      pg.computeVertexNormals();
      h.add(new THREE.Mesh(pg, m));
      for (const s of [-1, 1]) {
        for (const z of [-1, 1]) {
          const r = cylinder(0.008, 0.008, 0.28, matte('#fffaf0'), s * 0.6, -0.06, z * 0.24, 6);
          r.rotation.x = z * 0.95;
          h.add(r);
        }
      }
      h.position.y = 0.79;
      g.add(h);
      g.userData.hang = h;
      return g;
    },
  },
  bear: {
    n: 'Giant teddy',
    p: 50,
    w: 1.15,
    d: 1.05,
    use: 'bearh',
    like: [7, 6],
    cols: ['#c98d58', '#f3e3cc', '#f29ab0', '#8b94a6'],
    mk(c) {
      const m = fabric(c);
      const l = fabric('#' + color(c).lerp(color('#fff6e6'), 0.55).getHexString());
      const e = glossy('#2b2320', 0.2);
      return group(
        sphere(0.4, m, 0, 0.4, -0.08, 1, 1.02, 0.9),
        sphere(0.26, l, 0, 0.4, 0.17, 1, 1.05, 0.6),
        sphere(0.31, m, 0, 0.98, -0.04),
        sphere(0.12, m, -0.23, 1.23, -0.06),
        sphere(0.12, m, 0.23, 1.23, -0.06),
        sphere(0.07, l, -0.23, 1.23, 0.03, 1, 1, 0.6),
        sphere(0.07, l, 0.23, 1.23, 0.03, 1, 1, 0.6),
        sphere(0.13, l, 0, 0.91, 0.21, 1.1, 0.85, 0.8),
        sphere(0.035, e, 0, 0.96, 0.31, 1.4, 1, 0.8, 12),
        sphere(0.028, e, -0.11, 1.04, 0.235, 1, 1, 1, 10),
        sphere(0.028, e, 0.11, 1.04, 0.235, 1, 1, 1, 10),
        sphere(0.16, m, -0.34, 0.14, 0.24, 0.9, 0.85, 1.4),
        sphere(0.16, m, 0.34, 0.14, 0.24, 0.9, 0.85, 1.4),
        sphere(0.13, m, -0.42, 0.52, 0.06, 0.8, 1.6, 0.9),
        sphere(0.13, m, 0.42, 0.52, 0.06, 0.8, 1.6, 0.9),
        (() => {
          const b = bowModel(matte('#d9433a'), 0.13);
          b.position.set(0, 0.72, 0.2);
          return b;
        })(),
      );
    },
  },
  board: {
    n: 'Balance board',
    p: 30,
    w: 1.35,
    d: 0.8,
    use: 'bala',
    like: [5, 3.5],
    cols: ['#f6c86a', '#8ec9cf', '#f3a590'],
    mk(c) {
      const g = new THREE.Group();
      const r = cylinder(0.11, 0.11, 0.5, wood('#b57743'), 0, 0.11, 0, 20);
      r.rotation.x = HALF_PI;
      const b = group(
        roundedBox(1.25, 0.05, 0.62, 0.02, matte(c), 0, 0, 0),
        roundedBox(1.0, 0.012, 0.5, 0.004, fabric('#fffaf0'), 0, 0.03, 0),
      );
      b.position.y = 0.24;
      b.rotation.z = 0.14;
      g.add(r, b);
      g.userData.bd = b;
      return g;
    },
  },
  signal: {
    n: 'Signal light',
    p: 25,
    w: 0.5,
    d: 0.5,
    use: 'sign',
    like: [2.5, 2.5],
    cols: ['#f6c544', '#f29ab0', '#8fe0c0'],
    mk(c) {
      const b = sphere(
        0.13,
        new THREE.MeshLambertMaterial({
          color: c,
          emissive: c,
          emissiveIntensity: 0.25,
        }),
        0,
        1.02,
        0,
      );
      const g = group(
        cylinder(0.17, 0.2, 0.05, wood('#b57743'), 0, 0.03, 0),
        cylinder(0.022, 0.022, 0.86, wood('#b57743'), 0, 0.48, 0),
        cylinder(0.09, 0.07, 0.05, matte('#fffaf0'), 0, 0.9, 0),
        b,
      );
      g.userData.sig = b;
      return g;
    },
  },
  bag: {
    n: 'Paper bag',
    p: 5,
    w: 0.8,
    d: 1.15,
    use: 'bagg',
    like: [2.5, 9],
    cols: ['#d8b483', '#f3e3cc', '#c9b6f0'],
    mk(c) {
      const m = matte(c, {
        side: 2,
      });
      const g = new THREE.Group();
      const b = new THREE.Group();
      b.add(
        roundedBox(0.95, 0.012, 0.62, 0.004, m, 0, 0.01, 0),
        roundedBox(0.95, 0.012, 0.62, 0.004, m, 0, 0.56, 0),
        roundedBox(0.95, 0.55, 0.012, 0.004, m, 0, 0.285, 0.31),
        roundedBox(0.95, 0.55, 0.012, 0.004, m, 0, 0.285, -0.31),
        roundedBox(0.012, 0.55, 0.62, 0.004, m, -0.47, 0.285, 0),
      );
      for (const s of [-1, 1]) {
        const h = torus(0.09, 0.011, matte('#a5673c'), 0.5, s > 0 ? 0.57 : 0.02, 0, Math.PI);
        h.rotation.y = HALF_PI;
        h.rotation.z = s > 0 ? 0 : Math.PI;
        b.add(h);
      }
      const p = extrude(heartShape(0.1), 0.004, matte('#d9785f'));
      p.position.set(0, 0.3, 0.316);
      b.add(p);
      for (const [x, y, a] of [
        [-0.2, 0.2, 0.5],
        [0.15, 0.42, -0.35],
        [0.28, 0.18, 0.9],
        [-0.32, 0.4, -0.8],
      ]) {
        for (const s of [-1, 1]) {
          const l = roundedBox(
            0.2,
            0.006,
            0.004,
            0.001,
            matte('#7a5a34', {
              transparent: true,
              opacity: 0.28,
            }),
            x,
            y,
            s * 0.318,
          );
          l.rotation.z = a;
          b.add(l);
        }
      }
      const h2 = new THREE.Group();
      h2.add(b);
      h2.rotation.y = -Math.PI / 2;
      g.add(h2);
      g.userData.bagg = b;
      return g;
    },
  },
  steps: {
    n: 'Soft steps',
    p: 35,
    w: 1.35,
    d: 0.75,
    use: 'clim',
    like: [5, 5.5],
    cols: ['#b9a3d6', '#8fcfc4', '#f7c9b8'],
    mk(c) {
      const a = fabric(c);
      const b = fabric('#' + color(c).lerp(color('#fff'), 0.3).getHexString());
      return group(
        roundedBox(0.44, 0.2, 0.64, 0.05, a, -0.42, 0.1, 0),
        roundedBox(0.44, 0.4, 0.64, 0.05, b, 0, 0.2, 0),
        roundedBox(0.46, 0.6, 0.64, 0.05, a, 0.43, 0.3, 0),
      );
    },
  },
};

const moreDefaultActionLabels = {
  mirror: 'Look in the mirror',
  telly: 'Watch the birds',
  vac: ['Chase it', 'Ride it'],
  piano2: 'Play a tune',
  talk: 'Say something',
  snuffle: 'Sniff out treats',
  puzzle: 'Solve the puzzle',
  bubbler: 'Switch it on',
  launcher: 'Fire a ball',
  laundry: 'Climb in',
  hammock: 'Swing',
  bear: 'Cuddle up',
  board: 'Try to balance',
  signal: 'Flash hello',
  bag: ['Look inside', 'Crawl in'],
  steps: 'Climb up',
};

const moreFurnitureUses = {
  mirror: lookInMirror,
  telly: watchTelevision,
  vac: rideVacuum,
  paws: pawAtToy,
  talkb: pressTalkButtons,
  snuf: useSnuffleMat,
  puzz: solvePuzzleFeeder,
  bubm: useBubbleMachine,
  laun: diveInLaundry,
  *swing(pet, it) {
    yield* climbOn(pet, it, 0, 0, 0.44);
    pet.hangI = it;
    setStatus(pet, 'swinging in the hammock');
    holdPose(pet, 'lie', it.o.rotation.y + 0.5);
    yield seconds(2);
    if (pet.data.energy < 62 || chance(0.4)) {
      yield* slumber(pet, randomBetween(34, 18), it.o.rotation.y + 0.4);
    } else {
      for (let i = 0; i < 3; i++) {
        holdPose(
          pet,
          pick(pet.model.cat ? ['loaf', 'groom', 'lie'] : ['lie', 'chin', 'lie']),
          it.o.rotation.y + 0.5,
        );
        pet.slowBlink();
        yield randomBetween(5, 3);
      }
    }
    pet.hangI = null;
    changeNeed(pet, 'joy', 6);
    yield* climbOff(pet);
  },
  bearh: cuddleBigBear,
  bala: useBalanceBoard,
  sign: signOnFurniture,
  bagg: playInPaperBag,
  clim: climbWall,
};

export function setup() {
  Object.assign(FURNITURE, moreFurniture);
  Object.assign(DEFAULT_ACTION_LABELS, moreDefaultActionLabels);
  Object.assign(ACTIONS_BY_ITEM, {
    laundry: [action('Take a nap', 2, 'nap'), action('Make a nest', 2, 'nest')],
    mirror: [action('Sniff all over', 2, 'sniffit')],
    hammock: [action('Take a nap', 2, 'nap')],
    bear: [action('Sniff all over', 2, 'sniffit')],
  });
  Object.assign(FURNITURE_USES, moreFurnitureUses);
  /* the buttons ask, you answer */
  {
    cueTray.extend(
      (base) =>
        function (p) {
          return base(p);
        },
    );
    drawTray.extend(
      (base) =>
        function () {
          base();
          const p = session.selectedPet;
          if (
            p &&
            p.ask &&
            p.ask[1] > clock.now &&
            !session.gameButtons &&
            !taps.openItem &&
            !taps.openSpot &&
            session.menu === 'pet'
          ) {
            const k = p.ask[0];
            const b = createElement(
              'button',
              ['Give ' + p.data.name + ' a cuddle', 'Open the treat jar', 'Go outside', 'Play a game'][k],
              () => {
                p.ask = null;
                stopPetScript(p);
                p.data.tlk += 1;
                if (k === 0) {
                  playSolo(p, 'cuddle');
                } else if (k === 1) {
                  setMenu('food');
                } else if (k === 2) {
                  visitPlace('yard');
                } else {
                  setMenu('play');
                }
                changeNeed(p, 'joy', 5);
                drawTray();
              },
            );
            b.className = 'go';
            b.style.padding = '8px 20px';
            byId('tray').hidden = false;
            byId('tray').prepend(b);
          }
        },
    );
  }
}
