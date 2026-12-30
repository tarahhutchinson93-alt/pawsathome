/**
 * A bigger dog park, and dogs that play like dogs
 */
import * as THREE from 'three';
import { sound } from '../audio/sound-effects.js';
import { extendMethod } from '../core/extensible.js';
import { chancePerFrame, ease, lerp, pick, randomBetween, vec3 } from '../core/helpers.js';
import { HALF_PI, PI, TAU } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { emitParticles } from '../engine/particles.js';
import { canvasTexture, grassPalette, placeAt, treePalette } from '../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { petsHere } from '../house/travel.js';
import { ROCK_COLORS, fence, rockModel } from './countryside.js';
import { OUTINGS, guests, leafTree, parkBench, speckledTexture, updateCritters } from './destinations.js';
import { ribbon } from './hike-trail.js';
import { stageNow } from '../pets/behavior/decisions.js';
import { keepDistance, roamTo } from '../pets/movement/personal-space.js';
import { welcomePack } from '../pets/social/park-regulars.js';
import { isPetFree } from '../pets/social/together.js';
import { clock } from '../state/clock.js';
import { outing } from '../state/outing.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';
import { flowerModel } from '../wardrobe/base-items.js';
import { coneModel, flatRing } from '../wardrobe/hats.js';
import { glossy } from '../wardrobe/party-items.js';

export const AGILITY_COLORS = [
  [7.75, -0.15],
  [8.6, 0.55],
  [9.45, -0.15],
  [8.05, 1.15],
  [9.2, 1.2],
];
export const PARK_MARKINGS = vec3(-8.5, 0.46, 1);

export /* water jets, and a drizzle of life between the dogs */
const PARK_SCENERY = {
  agil: [1.4, 1.12],
  launch: [1.55, 1.3],
  king: [1.3, 1.1],
  pack: [1.6, 1.4],
  splashp: [1.35, 1.15],
  manners: [1.32, 1.05],
  pit: [1.25, 1],
  pal: [1.18, 1.05],
};

export let parkSceneryIndex = 1;

export function updateParkScenery(nar) {
  const s = session.selectedPet && session.selectedPet.script;
  const k = s && PARK_SCENERY[s.key];
  const t = k ? k[nar ? 0 : 1] : 1;
  return (parkSceneryIndex = lerp(parkSceneryIndex, t, ease(2, clock.frameSeconds)));
}

export const runSplashJets = (i) => {
  const j = OUTINGS.park.jets[i];
  j.v = 1.15;
  const s = vec3(j.x, 0.1, j.z);
  emitParticles(season.isWinter ? 'snow' : 'drop', s, 7, {
    z: 0.09,
    g: 4,
    vy: 2.6,
    sp: 0.8,
  });
  sound.splash();
};

export let parkCounter = 0;

/** Runs once at start-up, in the order listed in app/features.js. */
function extendMk(base) {
  return function (g) {
    this.br = [];
    for (let a = 0; a < 14; a++) {
      for (const r of [0.5, 1.1, 1.55]) {
        this.br.push([8.6 + Math.cos(a * 0.45) * r, 0.45 + Math.sin(a * 0.45) * r * 0.85]);
      }
    }
    for (let i = 0; i < 7; i++) {
      this.br.push([7.8 + i * 0.36, -2.15]);
    }
    for (let i = 0; i < 40; i++) {
      this.br.push([-20 + i, -4.75 + Math.sin((-20 + i) * 0.32) * 0.28]);
    }
    base.call(this, g);
    const ring = g.children.find((o) => o.geometry && o.geometry.type === 'RingGeometry');
    if (ring) {
      g.remove(ring);
    }
    g.add(
      ribbon(
        [...Array(14)].map((_, i) => [-19.5 + i * 3, -4.95 + Math.sin((-19.5 + i * 3) * 0.32) * 0.28]),
        1,
        () => 0,
      ),
    );
    const wd = wood('#b57743');
    const wh = matte('#fffaf0');
    const rd = matte('#e8604a');
    const ye = matte('#f6c544');
    const bl = matte('#4a9fb8');
    /* fence, gate and more trees all round */
    for (const q of [
      [-20, -6.3, -5.7, -6.3],
      [-3.9, -6.3, 20, -6.3],
    ]) {
      g.add(fence(...q, '#d9c3a0'));
    }
    {
      const G = group(
        cylinder(0.07, 0.08, 2.3, wd, -0.9, 1.15, 0, 12),
        cylinder(0.07, 0.08, 2.3, wd, 0.9, 1.15, 0, 12),
        roundedBox(2.3, 0.5, 0.08, 0.05, matte('#3f7f6a'), 0, 2.25, 0),
      );
      const s = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 0.4),
        matte('#fff', {
          transparent: true,
          map: canvasTexture(380, 80, (x) => {
            x.fillStyle = '#fff6e0';
            x.font = '800 46px Inter,sans-serif';
            x.textAlign = 'center';
            x.fillText('Dog Park', 190, 56);
            for (const X of [40, 340]) {
              x.beginPath();
              x.ellipse(X, 50, 13, 10, 0, 0, 7);
              x.fill();
              for (const [a, b] of [
                [-13, -10],
                [-5, -19],
                [5, -19],
                [13, -10],
              ]) {
                x.beginPath();
                x.arc(X + a, 48 + b, 5, 0, 7);
                x.fill();
              }
            }
          }),
        }),
      );
      s.position.set(0, 2.25, 0.05);
      G.add(s);
      G.scale.setScalar(0.88);
      placeAt(g, G, -4.8, 0, -6.3);
    }
    const L = treePalette();
    for (const [x, z, s] of [
      [-12.6, -3.6, 1.3],
      [12.7, -3.4, 1.25],
      [-13.5, -7.6, 1.5],
      [13.4, -7.4, 1.4],
      [-16.5, -5.4, 1.5],
      [16.6, -5.2, 1.5],
      [10.6, -8.4, 1.5],
      [-11.2, -9, 1.6],
    ]) {
      placeAt(g, leafTree(s, L), x, 0, z, x);
    }
    if (!season.isWinter) {
      for (let i = 0; i < 26; i++) {
        const f = flowerModel(pick(['#fff', '#ffe28a', '#f7b3c8', '#b79be8']), 0.05);
        const s = i % 2 ? 1 : -1;
        f.rotation.x = -1.2;
        f.position.set(s * randomBetween(13, 6.4), 0.09, randomBetween(-3.3, -4.1));
        g.add(f);
      }
    }
    /* agility: hoop, weave poles, A-frame */
    const hp = group(
      roundedBox(0.07, 1.5, 0.07, 0.02, wh, 0, 0.75, -0.55),
      roundedBox(0.07, 1.5, 0.07, 0.02, wh, 0, 0.75, 0.55),
      roundedBox(0.07, 0.07, 1.17, 0.02, wh, 0, 1.5, 0),
    );
    {
      const t = torus(0.42, 0.075, rd, 0, 0.8, 0);
      t.rotation.y = HALF_PI;
      hp.add(t);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785;
        const b = sphere(
          0.08,
          i % 2 ? wh : ye,
          0,
          0.8 + Math.sin(a) * 0.42,
          Math.cos(a) * 0.42,
          0.9,
          1,
          1,
          10,
        );
        if (i % 2) {
          hp.add(b);
        }
      }
      for (const s of [-1, 1]) {
        hp.add(roundedBox(0.5, 0.06, 0.09, 0.02, wh, 0, 0.03, s * 0.55));
      }
    }
    placeAt(g, hp, -6.5, 0, -1.7);
    for (let i = 0; i < 6; i++) {
      placeAt(
        g,
        group(
          cylinder(0.022, 0.022, 0.95, i % 2 ? rd : bl, 0, 0.48, 0, 10),
          cylinder(0.024, 0.024, 0.13, wh, 0, 0.62, 0, 10),
          cylinder(0.024, 0.024, 0.13, wh, 0, 0.3, 0, 10),
          cylinder(0.07, 0.08, 0.03, wh, 0, 0.015, 0, 14),
        ),
        -7.1 - i * 0.28,
        0,
        -1.7,
      );
    }
    {
      const A = new THREE.Group();
      for (const s of [-1, 1]) {
        const b = roundedBox(1.12, 0.05, 0.68, 0.02, s > 0 ? bl : ye, s * 0.42, 0.36, 0);
        b.rotation.z = -s * 0.72;
        A.add(b);
        for (let i = 0; i < 5; i++) {
          const r = roundedBox(0.035, 0.03, 0.66, 0.01, wh, 0, 0, 0);
          const k = (i + 0.7) / 5.6;
          r.position.set(s * k * 0.84, 0.76 * (1 - k) + 0.035, 0);
          r.rotation.z = -s * 0.72;
          A.add(r);
        }
      }
      placeAt(g, A, -9.75, 0, -1.7);
    }
    for (let i = 0; i < 15; i++) {
      const s = new THREE.Shape();
      s.moveTo(-0.12, 0);
      s.lineTo(0.12, 0);
      s.lineTo(0, -0.24);
      const f = new THREE.Mesh(
        new THREE.ShapeGeometry(s),
        matte(['#e98f6a', '#f6c86a', '#8ec9cf', '#c9b6e8'][i % 4], {
          side: 2,
        }),
      );
      f.position.set(-11 + i * 0.33, 2 - 0.22 * Math.sin((i / 14) * PI), -3.25);
      g.add(f);
    }
    for (const x of [-11.1, -6.3]) {
      g.add(cylinder(0.03, 0.035, 2.1, wd, x, 1.05, -3.25, 8));
    }
    /* the mound */
    {
      const G4 = grassPalette();
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(1, 36, 16, 0, TAU, 0, 1.6),
        matte('#fff', {
          map: speckledTexture(G4[0], G4.slice(1), 900, 5),
        }),
      );
      m.scale.set(1.02, 0.46, 0.78);
      placeAt(g, m, PARK_MARKINGS.x, 0, PARK_MARKINGS.z);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7;
        placeAt(
          g,
          ROCK_COLORS(randomBetween(0.11, 0.06), '#b9b2a6', 0.65),
          PARK_MARKINGS.x + Math.cos(a) * 1.03,
          0,
          PARK_MARKINGS.z + Math.sin(a) * 0.79,
          a,
        );
      }
    }
    /* ball machine */
    {
      const M = (this.gun = group(
        roundedBox(0.42, 0.44, 0.4, 0.06, rd, 0, 0.3, 0),
        roundedBox(0.44, 0.08, 0.42, 0.03, wh, 0, 0.3, 0),
        coneModel(0.2, 0.24, ye, 0, 0.62, 0, 20),
        cylinder(0.24, 0.17, 0.12, ye, 0, 0.7, 0, 20),
        (() => {
          const t = cylinder(0.09, 0.11, 0.34, matte('#4a5560'), 0.28, 0.4, 0, 18);
          t.rotation.z = -1.15;
          return t;
        })(),
      ));
      M.children[2].rotation.x = Math.PI;
      for (const [x, z] of [
        [-0.15, -0.14],
        [0.15, -0.14],
        [-0.15, 0.14],
        [0.15, 0.14],
      ]) {
        M.add(cylinder(0.03, 0.03, 0.1, matte('#4a5560'), x, 0.05, z, 8));
      }
      for (let i = 0; i < 5; i++) {
        M.add(
          sphere(
            0.06,
            fabric('#cfe04a'),
            Math.cos(i * 1.26) * 0.1,
            0.77,
            Math.sin(i * 1.26) * 0.1,
            1,
            1,
            1,
            12,
          ),
        );
      }
      placeAt(g, M, -4.15, 0, -1.3);
      for (const [x, z] of [
        [-4.6, -0.9],
        [-1.2, 2.3],
        [3.2, 2.35],
        [-3.7, 2.2],
        [6.2, 1.9],
      ]) {
        placeAt(g, sphere(0.055, fabric('#cfe04a'), 0, 0, 0, 1, 1, 1, 12), x, 0.055, z);
      }
    }
    /* splash pad */
    {
      const c = new THREE.Mesh(
        new THREE.CircleGeometry(1.75, 48),
        new THREE.MeshStandardMaterial({
          roughness: 0.28,
          envMapIntensity: 0.7,
          map: canvasTexture(256, 256, (x) => {
            const W = season.isWinter;
            [
              [128, W ? '#c9d8e6' : '#4a97b3'],
              [104, W ? '#e4edf6' : '#74b6c8'],
              [78, W ? '#c9d8e6' : '#dcb45c'],
              [52, W ? '#e4edf6' : '#74b6c8'],
              [26, W ? '#c9d8e6' : '#d8785c'],
            ].forEach(([r, k]) => {
              x.fillStyle = k;
              x.beginPath();
              x.arc(128, 128, r, 0, 7);
              x.fill();
            });
          }),
        }),
      );
      c.rotation.x = -Math.PI / 2;
      c.scale.y = 0.86;
      c.position.set(8.6, 0.016, 0.45);
      c.receiveShadow = true;
      g.add(c);
      this.jets = AGILITY_COLORS.map(([x, z]) => {
        g.add(cylinder(0.09, 0.1, 0.03, glossy('#b9c2c8', 0.3), x, 0.025, z, 16));
        const m = new THREE.MeshLambertMaterial({
          color: season.isWinter ? '#ffffff' : '#c8ecf7',
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
        });
        const j = group(
          cylinder(0.05, 0.035, 1, m, 0, 0.5, 0, 12),
          sphere(0.1, m, 0, 1, 0, 1.2, 0.6, 1.2, 12),
        );
        j.position.set(x, 0.03, z);
        j.scale.y = 0.01;
        j.visible = false;
        g.add(j);
        return {
          o: j,
          h: 0,
          v: 0,
          x,
          z,
        };
      });
    }
    /* digging pit */
    {
      const s = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 0.95),
        matte('#fff', {
          map: speckledTexture('#eed3a0', ['#e0c48e', '#f7e2b8', '#d6b67c'], 500, 2),
        }),
      );
      s.rotation.x = -Math.PI / 2;
      s.position.set(8.9, 0.014, -2.2);
      s.receiveShadow = true;
      g.add(s);
      for (const [x, z, w, r] of [
        [8.9, -2.72, 2.6, 0],
        [7.6, -2.2, 0.95, HALF_PI],
        [10.2, -2.2, 0.95, HALF_PI],
      ]) {
        const l = cylinder(0.075, 0.075, w, wood('#8a6242'), 0, 0, 0, 12);
        l.rotation.z = HALF_PI;
        placeAt(g, group(l), x, 0.06, z, r);
      }
      for (let i = 0; i < 7; i++) {
        placeAt(
          g,
          sphere(0.16, matte('#e6ca95'), 0, 0, 0, 1.5, 0.4, 1, 12),
          8 + i * 0.3,
          0.01,
          -2.45 + (i % 3) * 0.14,
        );
      }
    }
    /* fountain, second bench, shade sail */
    placeAt(
      g,
      group(
        cylinder(0.24, 0.28, 0.3, rockModel('#b9b2a6'), 0, 0.15, 0, 22),
        flatRing(0.235, 0.035, rockModel('#cbc4b8'), 0.31),
        cylinder(
          0.2,
          0.2,
          0.02,
          new THREE.MeshStandardMaterial({
            color: '#7cc4dc',
            roughness: 0.1,
          }),
          0,
          0.3,
          0,
          22,
        ),
        cylinder(0.03, 0.035, 0.55, rockModel('#cbc4b8'), 0, 0.32, -0.2, 10),
        sphere(0.05, rockModel('#cbc4b8'), 0, 0.6, -0.17),
      ),
      6.95,
      0,
      -2.6,
    );
    placeAt(g, parkBench(), 11.1, 0, -3.3, -0.25);
    this.sh = null;
  };
}

function extendKeepDistance(base) {
  return function (pet, dt) {
    if (pet.isSolid) {
      return;
    }
    const x = pet.pos.x;
    const z = pet.pos.z;
    const o = base(pet, dt);
    const dx = pet.pos.x - x;
    const dz = pet.pos.z - z;
    const d = Math.hypot(dx, dz);
    const m = (0.5 + pet.v * 0.75) * dt;
    if (d > m) {
      pet.pos.x = x + (dx / d) * m;
      pet.pos.z = z + (dz / d) * m;
    }
    return o;
  };
}

function extendUpdateCritters(base) {
  return function (dt) {
    base(dt);
    if (session.place !== 'yard' || session.outingKey !== 'park' || !OUTINGS.park.g) {
      return;
    }
    for (const j of OUTINGS.park.jets || []) {
      j.v = Math.max(0, j.v - dt);
      const h = j.v > 0 ? Math.min(1, (1.15 - j.v) * 5) * Math.min(1, j.v * 3) : 0;
      j.o.visible = h > 0.02;
      j.o.scale.y = Math.max(0.01, h * (0.78 + 0.06 * Math.sin(clock.now * 31 + j.x)));
      if (h > 0.4 && chancePerFrame(0.25)) {
        emitParticles(season.isWinter ? 'snow' : 'drop', vec3(j.x, h * 0.8, j.z), 1, {
          z: 0.07,
          g: 4,
          vy: 0.9,
        });
      }
    }
    if (
      session.selectedPet &&
      session.selectedPet.script &&
      session.selectedPet.script.stage &&
      PARK_SCENERY[session.selectedPet.script.key] &&
      (parkCounter -= dt) < 0
    ) {
      parkCounter = 0.8;
      for (const q of petsHere()) {
        if (
          q !== session.selectedPet &&
          isPetFree(q) &&
          session.selectedPet.isSolid &&
          Math.abs(q.pos.z + 1.7) < 0.75 &&
          q.pos.x < -5
        ) {
          roamTo(q, randomBetween(-2, -4.5), randomBetween(1.8, 0.2), true);
        } else if (
          q !== session.selectedPet &&
          isPetFree(q) &&
          q.pos.z > session.selectedPet.pos.z + 0.3 &&
          Math.abs(q.pos.x - session.selectedPet.pos.x) < 2.6
        ) {
          roamTo(
            q,
            session.selectedPet.pos.x +
              (q.pos.x > session.selectedPet.pos.x ? 1 : -1) *
                (Math.abs(session.selectedPet.pos.x) > 7
                  ? -Math.sign(session.selectedPet.pos.x) * (q.pos.x > session.selectedPet.pos.x ? 1 : -1)
                  : 1) *
                randomBetween(5, 3.6),
            randomBetween(-0.4, -1.8),
            true,
          );
        }
      }
    }
    if (!OUTINGS.park.busyJ && chancePerFrame(0.0045) && OUTINGS.park.jets) {
      runSplashJets((Math.random() * 5) | 0);
    }
    if (
      outing.parkTimer > 0 &&
      session.mode === 'play' &&
      (outing.parkTimer -= dt) <= 0 &&
      !outing.parkGreetings &&
      session.selectedPet &&
      !stageNow() &&
      guests.length
    ) {
      outing.parkGreetings = 1;
      welcomePack();
    }
  };
}

export function setup() {
  Object.assign(OUTINGS.park, {
    d: 'A big park with an agility line, a splash pad, a digging pit and a gang of regulars',
    hi: 'The dog park! The regulars have spotted you.',
    grassReach: 12.5,
    b: {
      x0: -11.2,
      x1: 11.2,
      z0: -2.9,
      z1: 2.5,
    },
  });
  OUTINGS.park.obs.push(
    [-6.5, -1.7, 0, 0.12, 1.1],
    [-7.8, -1.7, 0, 1.75, 0.25],
    [-9.75, -1.7, 0, 1.7, 0.7],
    [-8.5, 1, 0, 1.7, 1.25],
    [-4.15, -1.3, 0, 0.55, 0.5],
    [6.95, -2.6, 0, 0.6, 0.55],
  );
  extendMethod(OUTINGS.park, 'mk', extendMk);
  /* water jets, and a drizzle of life between the dogs */
  keepDistance.extend(extendKeepDistance);
  updateCritters.extend(extendUpdateCritters);
}
