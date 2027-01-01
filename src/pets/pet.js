/**
 * A living pet
 */
import * as THREE from 'three';
import { clamp, color, lerp, randomBetween, smoothstep, vec3 } from '../core/helpers.js';
import { PI, TAU } from '../core/units.js';
import {
  CLOTH_KINDS,
  baseMaterial,
  createClothMaterial,
  createFurMaterial,
  matte,
} from '../engine/materials.js';
import { capGeometry, sphere, torus } from '../engine/shapes.js';
import { aimHead } from './animation/aim-head.js';
import { animateFace } from './animation/animate-face.js';
import { measureGait } from './animation/measure-gait.js';
import { placeLegs } from './animation/place-legs.js';
import { poseEarsAndTail } from './animation/pose-ears-and-tail.js';
import { poseTorso } from './animation/pose-torso.js';
import { restOnGround } from './animation/rest-on-ground.js';
import { rollBody } from './animation/roll-body.js';
import { settleIntoPose } from './animation/settle-into-pose.js';
import { steer } from './animation/steer.js';
import { BONE_NAMES, BONE_PARENTS, bodyFor, isHexColor } from './body/body-builder.js';
import { hasGear } from './care/care-gear.js';
import { careOf, cloudMaterial, fitCareGear } from './care/special-needs.js';
import { petScale, seniorAmount } from './growth/life-stages.js';
import { ITEMS_BY_ID, WARDROBE_SLOTS } from '../wardrobe/base-items.js';

export const POSES = {
  stand: {
    hh: 0.95,
    sh: 0.95,
  },
  sit: {
    hh: 0.4,
    sh: 1,
    rf: 0.17,
    hp: -0.05,
  },
  lie: {
    hh: 0.35,
    sh: 0.43,
    ff: 0.2,
    rf: 0.14,
  },
  sleep: {
    hh: 0.32,
    sh: 0.36,
    ff: 0.2,
    rf: 0.12,
    hp: 0.5,
    ny: 0.3,
  },
  beg: {
    hh: 0.55,
    sh: 2.0,
    rf: 0.1,
    fa: 1,
    hp: -0.1,
  },
  bow: {
    hh: 1,
    sh: 0.5,
    ff: 0.22,
    hp: -0.25,
  },
  eat: {
    hh: 0.95,
    sh: 0.72,
    ff: 0.1,
    hp: 0.95,
  },
  shake: {
    hh: 0.4,
    sh: 1,
    rf: 0.17,
    paw: 1,
    hp: -0.1,
  },
  loaf: {
    hh: 0.34,
    sh: 0.42,
    ff: 0.02,
    rf: 0.12,
  },
  groom: {
    hh: 0.4,
    sh: 1,
    rf: 0.17,
    paw: 1,
    li: 1,
    hp: 0.42,
  },
  scratch: {
    hh: 0.42,
    sh: 0.98,
    rf: 0.17,
    sc: 1,
    hp: 0.1,
  },
  knead: {
    hh: 0.8,
    sh: 0.78,
    kn: 1,
    hp: 0.12,
  },
  crouch: {
    hh: 0.74,
    sh: 0.56,
    ff: 0.1,
    hp: -0.3,
  },
  stretch: {
    hh: 1.02,
    sh: 0.46,
    ff: 0.27,
    rf: -0.05,
    hp: -0.3,
  },
  sniff: {
    hh: 0.95,
    sh: 0.74,
    hp: 0.85,
  },
  lick: {
    hh: 0.95,
    sh: 0.9,
    hp: 0.42,
  },
  dig: {
    hh: 1.02,
    sh: 0.64,
    ff: 0.1,
    kn: 1.5,
    hp: 0.6,
  },
  curl: {
    hh: 0.31,
    sh: 0.31,
    ff: 0.1,
    rf: 0.16,
    hp: 0.62,
    cu: 1,
  },
  arch: {
    hh: 1.06,
    sh: 1.04,
    ff: -0.09,
    rf: 0.09,
    hp: 0.35,
    ar: 1,
  },
  claw: {
    hh: 0.62,
    sh: 1.75,
    rf: 0.02,
    fa: 1,
    cw: 1,
    hp: -0.25,
  },
  gnaw: {
    hh: 0.35,
    sh: 0.42,
    ff: 0.2,
    rf: 0.14,
    hp: 0.6,
  },
  snoop: {
    hh: 0.98,
    sh: 0.9,
    hp: 0.3,
  },
  boop: {
    hh: 1,
    sh: 1.08,
    bx: 0.09,
    hp: -0.12,
  },
  five: {
    hh: 0.4,
    sh: 1,
    rf: 0.17,
    paw: 1,
    li: 0.95,
    hp: -0.15,
  },
  sploot: {
    hh: 0.3,
    sh: 0.42,
    ff: 0.2,
    rf: -0.3,
    hp: 0.1,
  },
  chin: {
    hh: 0.33,
    sh: 0.37,
    ff: 0.24,
    rf: 0.14,
    hp: 0.45,
  },
  squat: {
    hh: 0.6,
    sh: 1,
    rf: 0.12,
    hp: -0.05,
  },
  reach: {
    hh: 0.9,
    sh: 1.25,
    fa: 0.8,
    hp: -0.45,
  },
};

export /* critically damped spring: eases in as well as out, so nothing starts or stops with a jerk. T: about how long it takes */
const springDamp = (o, k, x, to, T, dt, mx = 1e9) => {
  if (dt <= 0) {
    return x;
  }
  const w = 2 / T;
  const q = w * dt;
  const e = 1 / (1 + q + 0.48 * q * q + 0.235 * q * q * q);
  const c = clamp(x - to, -mx * T, mx * T);
  const v = o[k] || 0;
  const t = (v + w * c) * dt;
  o[k] = (v - w * t) * e;
  return x - c + (c + t) * e;
};

export const LOW_POSES = ['lie', 'sleep', 'loaf', 'curl', 'gnaw', 'chin', 'sploot'];
export const MOVING_POSES = ['stand', 'crouch', 'sniff', 'snoop', 'dig', 'eat'];

export /* how each nature carries itself. sp: pace, hp: head low or high, wag, bob: bounce, lid: sleepy eyes */
const MOVEMENT_STYLES = {
  loving: {
    sp: 1.02,
    hp: -0.02,
    wag: 0.18,
    bob: 0.25,
    lid: 0.05,
  },
  brave: {
    sp: 1.1,
    hp: -0.16,
    wag: 0.06,
    bob: 0.05,
    lid: -0.05,
  },
  fearful: {
    sp: 0.86,
    hp: 0.22,
    wag: -0.12,
    bob: 0,
    lid: -0.12,
  },
  mischief: {
    sp: 1.14,
    hp: 0.1,
    wag: 0.08,
    bob: 0.3,
    lid: 0.12,
  },
  playful: {
    sp: 1.24,
    hp: -0.06,
    wag: 0.22,
    bob: 0.85,
    lid: -0.06,
  },
  sleepy: {
    sp: 0.74,
    hp: 0.2,
    wag: -0.08,
    bob: 0,
    lid: 0.42,
  },
  curious: {
    sp: 0.96,
    hp: 0.16,
    wag: 0.05,
    bob: 0.15,
    lid: -0.08,
  },
  proud: {
    sp: 0.88,
    hp: -0.24,
    wag: -0.12,
    bob: 0,
    lid: 0.24,
  },
  foodie: {
    sp: 0.94,
    hp: 0.08,
    wag: 0.08,
    bob: 0.1,
    lid: 0.05,
  },
  chatty: {
    sp: 1.04,
    hp: -0.08,
    wag: 0.12,
    bob: 0.3,
    lid: 0,
  },
  gentle: {
    sp: 0.84,
    hp: 0.03,
    wag: 0.04,
    bob: 0,
    lid: 0.14,
  },
};

export const POSE_KEYS = [
  'hr',
  'hh',
  'sh',
  'ff',
  'rf',
  'hp',
  'ny',
  'fa',
  'paw',
  'bx',
  'li',
  'sc',
  'kn',
  'cu',
  'ar',
  'cw',
  'mt',
];

export /* iris: dark rim, fine fibres, a lighter ring round the pupil */
const irisCache = {};

export function createIrisMaterial(col) {
  if (irisCache[col]) {
    return irisCache[col];
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const x = c.getContext('2d');
  const k = color(col);
  const hx = (m, a) => '#' + k.clone().lerp(color(a), m).getHexString();
  const g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, hx(0.35, '#fff2c0'));
  g.addColorStop(0.45, hx(0.12, '#ffffff'));
  g.addColorStop(0.8, hx(0.25, '#201008'));
  g.addColorStop(1, hx(0.8, '#120805'));
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 120; i++) {
    x.strokeStyle = i % 2 ? '#ffffff1f' : '#0000002b';
    x.lineWidth = 1 + Math.random();
    const a = Math.random() * 256;
    x.beginPath();
    x.moveTo(a, 8 + Math.random() * 12);
    x.lineTo(a + Math.random() * 6 - 3, 58);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (irisCache[col] = new THREE.MeshStandardMaterial({
    map: t,
    roughness: 0.12,
    emissive: '#ffffff',
    emissiveMap: t,
    emissiveIntensity: 0.2,
    envMapIntensity: 0.8,
  }));
}

export let blobShadowTexture;

export const getBlobShadowTexture = () =>
  blobShadowTexture ||
  (blobShadowTexture = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 63);
    g.addColorStop(0, '#ffff');
    g.addColorStop(0.45, '#fff9');
    g.addColorStop(1, '#fff0');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })());

/** Seconds before a walk is abandoned: never fewer than `least`. */
const WALK_PATIENCE = { least: 12, perStep: 3.5 };

export class Pet {
  constructor(d) {
    this.data = d;
    const M = (this.model = bodyFor(d));
    this.root = new THREE.Group();
    this.flip = new THREE.Group();
    this.root.add(this.flip);
    this.bones = {};
    this.tryingOn = {};
    for (const n of BONE_NAMES) {
      const b = (this.bones[n] = new THREE.Bone());
      const p = BONE_PARENTS[n];
      const q = p ? M.B[p] : [0, 0, 0];
      const a = M.B[n];
      b.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]);
      b.userData.p = b.position.clone();
      (p ? this.bones[p] : this.flip).add(b);
    }
    this.root.updateMatrixWorld(true);
    this.sk = new THREE.Skeleton(BONE_NAMES.map((n) => this.bones[n]));
    const add = (g, m) => {
      const s = new THREE.SkinnedMesh(g, m);
      s.frustumCulled = false;
      this.flip.add(s);
      s.bind(this.sk, new THREE.Matrix4());
      return s;
    };
    this.addSkin = add;
    this.base = add(M.g, baseMaterial);
    this.base.castShadow = true;
    this.fur = add(M.sg, createFurMaterial(M));
    this.fur.receiveShadow = false;
    this.at = (bn, o, p) => {
      const w = M.B[bn];
      if (p) {
        o.position.copy(p);
      }
      o.position.x -= w[0];
      o.position.y -= w[1];
      o.position.z -= w[2];
      this.bones[bn].add(o);
      return o;
    };
    this.blob = new THREE.Mesh(
      new THREE.PlaneGeometry(M.Rb * 4.6, M.L + M.Rb * 3.4),
      new THREE.MeshBasicMaterial({
        map: getBlobShadowTexture(),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        color: '#4a2a18',
      }),
    );
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.position.set(0, 0.02, 0.03);
    this.root.add(this.blob);
    this.face();
    this.worn = [];
    this.cur = {};
    for (const k of POSE_KEYS) {
      this.cur[k] = POSES.stand[k] || 0;
    }
    this.pose = 'stand';
    this.pos = vec3(0, 0, 0);
    this.yaw = 0;
    this.v = 0;
    this.ph = randomBetween(6);
    this.lookYaw = 0;
    this.lookPitch = 0;
    this.lid = 0;
    this.blink = randomBetween(3);
    this.wag = 0.3;
    this.delight = 0;
    this.rollAngle = 0;
    this.jump = 0;
    this.jumpTime = 9;
    this.activity = 'idle';
    this.t = randomBetween(2);
    this.foam = [];
    this.spin = 0;
    this.earVelocity = 0;
    this.earAngle = 0;
    this.tongue = 0;
    this.turnSpeed = 0;
    this.gaitPhase = randomBetween(1);
    this.groundLift = 0;
    this.jaw = 0;
    this.jawT = 0;
    this.off = {
      fL: 0.25,
      fR: 0.75,
      rL: 0,
      rR: 0.5,
    };
    this.F = {};
    for (const q of ['fL', 'fR', 'rL', 'rR']) {
      this.F[q] = {
        x: 0,
        z: 0,
        sw: false,
        k: 1,
        fx: 0,
        fz: 0,
        new: 1,
      };
      this.bones[q + 'u'].rotation.order = 'ZXY';
    }
    this.root.scale.setScalar(petScale(d));
    this.dress();
    fitCareGear(this);
  }
  face() {
    const M = this.model;
    const blk = new THREE.MeshStandardMaterial({
      color: '#140d0b',
      roughness: 0.08,
      envMapIntensity: 1.1,
    });
    const irs = [
      isHexColor(this.data.eye) ? this.data.eye : M.b.eye,
      isHexColor(this.data.eye2)
        ? this.data.eye2
        : isHexColor(this.data.eye)
          ? this.data.eye
          : M.b.eye2 || M.b.eye,
    ];
    const rim = matte(M.cat ? '#3a2a26' : '#2a1c18');
    const wh = new THREE.MeshBasicMaterial({
      color: '#fff',
    });
    const r = M.er;
    this.lids = [];
    this.arcs = [];
    this.pup = [];
    const bl = careOf(this.data).blind;
    M.eyes.forEach((e, i) => {
      const s = i ? -1 : 1;
      const g = new THREE.Group();
      g.rotation.y = s * 0.2;
      g.scale.set(1, 1.06, 0.72);
      g.add(sphere(r, blk));
      const rm = torus(r * 0.985, r * 0.075, rim, 0, 0, r * 0.12);
      g.add(rm);
      const a = new THREE.Mesh(
        capGeometry(r * 1.012, M.cat ? 1.05 : 0.9),
        createIrisMaterial(
          bl
            ? '#9db9cc'
            : seniorAmount(this.data)
              ? '#' +
                color(irs[i])
                  .lerp(color('#aebbc8'), seniorAmount(this.data) * 0.5)
                  .getHexString()
              : irs[i],
        ),
      );
      const p = new THREE.Mesh(capGeometry(r * 1.024, M.cat ? 0.74 : 0.6), blk);
      if (bl) {
        p.material = cloudMaterial;
        p.scale.set(0.8, 0.8, 1);
      }
      this.pup.push(p);
      g.add(a, p);
      for (const [x, y, q] of [
        [-0.3, 0.42, 0.25],
        [0.3, -0.36, 0.12],
      ]) {
        const h = new THREE.Mesh(capGeometry(r * 1.045, q), wh);
        h.rotation.set(-y, x, 0);
        g.add(h);
      }
      const l = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 22, 12, 0, TAU, 0, 1.62), matte(M.lid[i]));
      g.add(l);
      this.lids.push(l);
      const arc = torus(r * 0.72, r * 0.085, blk, 0, -r * 0.42, r * 0.92, Math.PI);
      arc.visible = false;
      g.add(arc);
      this.arcs.push(arc);
      this.at('head', g, e.clone().add(vec3(0, 0, -r * 0.36)));
    });
    const n = M.nose;
    const hs = M.hs;
    const nm = M.cat
      ? matte(M.b.nose || '#e58d8a')
      : new THREE.MeshStandardMaterial({
          color: M.b.nose || '#231816',
          roughness: 0.32,
          envMapIntensity: 1.3,
        });
    const no = sphere(hs * (M.cat ? 0.085 : 0.15), nm, 0, 0, 0, 1.25, 0.85, 0.75, M.b.nose2 ? 40 : 20);
    if (M.b.nose2) {
      const g = no.geometry;
      const P = g.attributes.position;
      const a = color(M.b.nose || (M.cat ? '#4a3a3a' : '#231816'));
      const b = color(M.b.nose2);
      const o = new Float32Array(P.count * 3);
      const k = 1 / (hs * (M.cat ? 0.085 : 0.15));
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i) * k;
        const y = P.getY(i) * k;
        const z = P.getZ(i) * k;
        const t =
          clamp(
            smoothstep(0.34, 0.24, Math.hypot(x + 0.42, (y + 0.12) * 1.1, z * 0.0)) +
              smoothstep(0.2, 0.12, Math.hypot(x - 0.5, y + 0.3)) +
              smoothstep(0.16, 0.1, Math.hypot(x - 0.08, y + 0.55)),
            0,
            1,
          ) * smoothstep(-0.1, 0.3, z);
        o[i * 3] = lerp(a.r, b.r, t);
        o[i * 3 + 1] = lerp(a.g, b.g, t);
        o[i * 3 + 2] = lerp(a.b, b.b, t);
      }
      g.setAttribute('color', new THREE.BufferAttribute(o, 3));
      nm.color.set('#fff');
      nm.vertexColors = true;
    }
    this.at('head', no, n.clone().add(vec3(0, 0, 0.003)));
    if (!M.cat) {
      this.at(
        'head',
        sphere(hs * 0.035, wh, 0, 0, 0, 1.6, 0.8, 0.6, 8),
        n.clone().add(vec3(-hs * 0.05, hs * 0.07, hs * 0.1)),
      );
    }
    const my = n.y - hs * (M.cat ? 0.16 : 0.24);
    const dm = matte('#4a2d22');
    for (const s of [1, -1]) {
      const w = hs * (M.cat ? 0.1 : 0.13);
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const x = (s * w * 2 * i) / 6;
        const y = my - Math.sin((i / 6) * PI) * hs * 0.07;
        const p = M.surf([x, y, n.z + 0.2], [0, 0, -1]);
        p.z += 0.004 + Math.max(0, M.fl - 0.038) * 0.45;
        pts.push(p);
      }
      this.at(
        'head',
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, hs * 0.017, 6), dm),
        vec3(0, 0, 0),
      );
    }
    const pt = M.surf([0, my + 0.004, n.z + 0.2], [0, 0, -1]);
    this.at(
      'head',
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.LineCurve3(n.clone().add(vec3(0, -hs * 0.06, -0.004)), pt.add(vec3(0, 0, 0.004))),
          2,
          hs * 0.014,
          6,
        ),
        dm,
      ),
      vec3(0, 0, 0),
    );
    this.tongueMesh = this.at(
      'head',
      sphere(hs * 0.13, matte('#f27f8b'), 0, 0, 0, 0.95, 1.25, 0.4),
      vec3(0, my - hs * 0.16, M.surf([0, my - hs * 0.1, n.z + 0.2], [0, 0, -1]).z + 0.001),
    );
    this.tongueMesh.visible = false;
    this.mouthMesh = this.at(
      'head',
      sphere(hs * (M.cat ? 0.1 : 0.15), matte('#7c2f35'), 0, 0, 0, 1, 1, 0.45),
      vec3(0, my - hs * 0.12, M.surf([0, my - hs * 0.08, n.z + 0.2], [0, 0, -1]).z - hs * 0.015),
    );
    this.mouthMesh.scale.y = 0.01;
    this.mouthMesh.visible = false;
    if (M.cat) {
      const wm = new THREE.LineBasicMaterial({
        color: '#fffdf5',
        transparent: true,
        opacity: 0.8,
      });
      for (const s of [1, -1]) {
        for (let i = 0; i < 3; i++) {
          const a = M.surf([s * hs * 0.24, n.y - hs * (0.1 + i * 0.07), n.z + 0.2], [0, 0, -1]);
          this.at(
            'head',
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([
                a,
                a.clone().add(vec3(s * hs * 0.85, hs * (0.12 - i * 0.14), -hs * 0.1)),
              ]),
              wm,
            ),
            vec3(0, 0, 0),
          );
        }
      }
    }
    this.hits = [
      ['head', M.hc, hs * 1.12],
      ['body', [0, M.H, M.rz + 0.04], M.Rb * 1.35],
      ['body', [0, M.H, 0], M.Rb * 1.3],
      ['chest', [0, M.H, M.hz - 0.03], M.Rb * 1.35],
    ].map(([b, c, r]) => ({
      b,
      c: vec3(...c).sub(vec3(...M.B[b])),
      r,
    }));
  }
  /** What it has on right now, with anything it is only trying on over its own clothes. */
  outfit() {
    return { ...this.data.wear, ...this.tryingOn };
  }
  dress() {
    for (const o of this.worn) {
      if (o.parent) {
        o.parent.remove(o);
      }
      if (o.isSkinnedMesh) {
        o.material.dispose();
      } else {
        o.traverse((m) => m.geometry && m.geometry.dispose());
      }
    }
    this.worn = [];
    this.wings = [];
    this.kinds = [];
    this.neckwearPieces = [];
    const outfit = this.outfit();
    if (hasGear(this.data, 'socks')) outfit.feet ??= { id: 'socks', c: 2 };
    for (const [slot] of WARDROBE_SLOTS) {
      const w = outfit[slot];
      if (!w || !ITEMS_BY_ID[w.id]) {
        continue;
      }
      const it = ITEMS_BY_ID[w.id];
      for (const [b, o] of it.make(this.model, w.x || it.cols[w.c] || it.cols[0], w)) {
        let m;
        if (b === 'cloth') {
          m = this.addSkin(this.model.g, createClothMaterial(this.model, o));
          this.kinds.push(CLOTH_KINDS[o.kind]);
        } else {
          if (b === 'neck') {
            m = new THREE.Group();
            const N = this.model.B.neck;
            const K = this.model.B.chest;
            m.position.set(N[0] - K[0], N[1] - K[1], N[2] - K[2]);
            o.position.sub(vec3(...N));
            m.add(o);
            this.bones.chest.add(m);
            this.neckwearPieces.push([m, slot === 'body' ? 0.18 : 0.42]);
          } else {
            m = this.at(b, o);
          }
          o.traverse((x) => {
            if (x.isMesh) {
              x.castShadow = true;
            }
            if (x.userData.flap) {
              this.wings.push(x);
            }
          });
        }
        m.userData.slot = slot;
        this.worn.push(m);
      }
    }
    if (this.bare) {
      this.worn.forEach((o) => (o.visible = false));
    }
    this.coat();
  }
  coat() {
    const k = this.bare ? [] : this.kinds || [];
    this.fur.material = createFurMaterial(this.model, k, this.data.trim ?? 1);
  }
  undress(b) {
    this.bare = b;
    this.worn.forEach((o) => (o.visible = !b));
    this.coat();
  }
  set(act, o = {}) {
    this.activity = act;
    // a roll that has not begun is called off by walking away; one under way finishes
    if (act === 'walk' && !this.rollTime) {
      this.rolling = false;
    }
    this.t = o.t ?? randomBetween(6, 3);
    this.to = o.to || null;
    this.fast = !!o.fast;
    this.then = o.then || null;
    this.pose = o.pose || 'stand';
    this.wp = o.wp || null;
    if (this.sideRollAngle) {
      this.sideRollAngle = 0;
    }
  }
  go(x, z, fast, then, wp) {
    this.set('walk', {
      to: vec3(x, 0, z),
      fast,
      then,
      wp,
      // long walks and slow walkers need longer than short ones before giving up
      t: Math.max(WALK_PATIENCE.least, Math.hypot(x - this.pos.x, z - this.pos.z) * WALK_PATIENCE.perStep),
    });
  }
  slowBlink() {
    this.slowBlinkTimer = 2.2;
  }
  yawn() {
    this.yawnTimer = 1.7;
  }
  open(t = 0.28) {
    this.jawT = t;
  }
  hop(h = 0.35) {
    this.jumpTime = 0;
    this.jumpHeight = h;
  }
  nudge(x, z, t = 0.3) {
    this.nx = x;
    this.nz = z;
    this.nudgeTime = t;
  }
  ground() {
    for (const q in this.F) {
      this.F[q].new = 1;
    }
  }
  faceTo(x, z) {
    this.wantYaw = Math.atan2(x - this.pos.x, z - this.pos.z);
  }
  headPos() {
    return this.bones.head.getWorldPosition(vec3(0, 0, 0)).add(vec3(0, 0.1, 0));
  }
  update(dt, time) {
    const frame = {};
    steer(this, frame, dt, time);
    settleIntoPose(this, frame, dt, time);
    measureGait(this, frame, dt, time);
    rollBody(this, frame, dt, time);
    poseTorso(this, frame, dt, time);
    placeLegs(this, frame, dt, time);
    aimHead(this, frame, dt, time);
    poseEarsAndTail(this, frame, dt, time);
    restOnGround(this, frame, dt, time);
    animateFace(this, frame, dt, time);
  }
  hit(ray) {
    let best = null;
    const v = vec3(0, 0, 0);
    const q = vec3(0, 0, 0);
    for (const h of this.hits) {
      v.copy(h.c);
      this.bones[h.b].localToWorld(v);
      const r = ray.intersectSphere(new THREE.Sphere(v, h.r * this.root.scale.x), q);
      if (r) {
        const d = q.distanceTo(ray.origin);
        if (!best || d < best.d) {
          best = {
            d,
            p: q.clone(),
            b: h.b,
            pet: this,
          };
        }
      }
    }
    return best;
  }
  remove() {
    if (this.root.parent) {
      this.root.parent.remove(this.root);
    }
    this.sk.dispose();
    this.root.traverse((o) => {
      if (!o.geometry) {
        return;
      }
      if (o.isSkinnedMesh) {
        if (o !== this.base && o !== this.fur) {
          o.material.dispose();
        }
      } else {
        o.geometry.dispose();
      }
    });
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  for (const [k, v] of Object.entries({
    sit: 0.95,
    lie: 1,
    sleep: 1,
    chin: 1,
    sploot: 1,
    loaf: 1,
    curl: 1,
    gnaw: 1,
    shake: 0.95,
    groom: 0.95,
    scratch: 0.95,
    five: 0.95,
    crouch: 0.3,
    beg: 0.45,
    claw: 0.15,
  })) {
    POSES[k].mt = v;
  }
  /* critically damped spring: eases in as well as out, so nothing starts or stops with a jerk. T: about how long it takes */
  for (const [k, v] of Object.entries({
    lie: 0.85,
    gnaw: 0.7,
    sleep: 1,
    chin: 0.9,
  })) {
    POSES[k].hr = v;
  }
}
