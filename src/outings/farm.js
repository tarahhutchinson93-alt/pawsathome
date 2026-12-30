/**
 * A bigger, livelier farm
 */
import * as THREE from 'three';
import { openChores } from '../activities/farm/chores.js';
import { FARM_ANIMAL_NAMES } from '../activities/outings/countryside-activities.js';
import { VOICE_CLIPS } from '../audio/recordings.js';
import { extendMethod } from '../core/extensible.js';
import { clamp, ease, lerp, pick, randomBetween, vec3 } from '../core/helpers.js';
import { HALF_PI, PI, TAU } from '../core/units.js';
import { animalSpeak, faceVisitor, strollTo } from '../creatures/animal-behavior.js';
import { cowModel } from '../creatures/cow.js';
import { pigModel } from '../creatures/pig.js';
import { sheepModel } from '../creatures/sheep.js';
import { duckModel } from '../creatures/small-wildlife.js';
import { matte } from '../engine/materials.js';
import { emitParticles } from '../engine/particles.js';
import { canvasTexture, placeAt, treePalette } from '../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { SPOTS_BY_PLACE, startsActivity, startsSpotAction, tapWorld } from '../input/tap-targets.js';
import { ROCK_COLORS, fence } from './countryside.js';
import { OUTINGS, leafTree, updateCritters } from './destinations.js';
import { dirtMaterial } from './hike-trail.js';
import { savedGame } from '../save/game-save.js';
import { clock } from '../state/clock.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';
import { taps } from '../state/taps.js';
import { flowerModel } from '../wardrobe/base-items.js';
import { coneModel, flatRing } from '../wardrobe/hats.js';
import { glossy } from '../wardrobe/party-items.js';

export const FARM_GIFTS = [
  'bunting on the barn',
  'barrels full of flowers',
  'lanterns along the fence',
  'a row of giant sunflowers',
  'a pinwheel windmill',
  'a golden rooster on the roof',
];

export function farmGift(g, n) {
  const T = new THREE.Group();
  if (n === 0) {
    const cs = ['#e98f6a', '#f6c86a', '#8ec9cf', '#c9b6e8'];
    const s = new THREE.Shape();
    s.moveTo(-0.13, 0);
    s.lineTo(0.13, 0);
    s.lineTo(0, -0.27);
    for (let i = 0; i < 12; i++) {
      const f = new THREE.Mesh(
        new THREE.ShapeGeometry(s),
        matte(cs[i % 4], {
          side: 2,
        }),
      );
      f.position.set(2.45 + i * 0.31, 2.5 - 0.16 * Math.sin((i / 11) * PI), -4.95 + i * 0.07);
      f.rotation.y = -0.22;
      T.add(f);
    }
  }
  if (n === 1) {
    for (const [x, z] of [
      [2.75, -3.3],
      [5.7, -3.2],
      [-1.55, -2.75],
    ]) {
      const b = group(
        cylinder(0.24, 0.2, 0.42, wood('#a8683b'), 0, 0.21, 0, 18),
        flatRing(0.235, 0.016, matte('#6a5a50'), 0.32),
        flatRing(0.21, 0.016, matte('#6a5a50'), 0.1),
        cylinder(0.21, 0.21, 0.02, matte('#6a4630'), 0, 0.42, 0, 18),
      );
      for (let i = 0; i < 9; i++) {
        const f = flowerModel(['#f29ab0', '#fff4e0', '#f6c544', '#c9b6e8'][i % 4], 0.06);
        f.position.set(Math.cos(i * 2.4) * 0.15, 0.5 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.13);
        f.rotation.x = -0.7;
        b.add(
          sphere(
            0.06,
            fabric('#5f9e57'),
            Math.cos(i * 2.4) * 0.13,
            0.45,
            Math.sin(i * 2.4) * 0.12,
            1,
            0.7,
            1,
            8,
          ),
          f,
        );
      }
      placeAt(T, b, x, 0, z);
    }
  }
  if (n === 2) {
    for (let i = 0; i < 8; i++) {
      const x = -6 + i * 1.15;
      if (x > 1.2) {
        break;
      }
      placeAt(
        T,
        group(
          cylinder(0.015, 0.015, 0.5, matte('#4a5560'), 0, 1.08, 0, 6),
          roundedBox(
            0.15,
            0.2,
            0.15,
            0.02,
            new THREE.MeshBasicMaterial({
              color: '#ffe3a0',
            }),
            0,
            1.3,
            0,
          ),
          roundedBox(0.19, 0.03, 0.19, 0.01, matte('#4a5560'), 0, 1.42, 0),
        ),
        x,
        -0.05,
        -2.95 - (x > -1.9 ? 1.15 : 0),
      );
    }
  }
  if (n === 3) {
    for (let i = 0; i < 9; i++) {
      const s = 1 + ((i * 7) % 4) * 0.14;
      const f = group(
        cylinder(0.03, 0.035, 1.7 * s, matte('#5f9e4b'), 0, 0.85 * s, 0, 8),
        sphere(0.13, matte('#6a4426'), 0, 1.72 * s, 0.06, 1, 1, 0.5, 14),
        sphere(0.14, fabric('#5f9e57'), 0.12, 0.9 * s, 0, 1.3, 0.3, 0.7, 8),
        sphere(0.14, fabric('#5f9e57'), -0.12, 0.6 * s, 0, 1.3, 0.3, 0.7, 8),
      );
      for (let k = 0; k < 13; k++) {
        const a = (k / 13) * TAU;
        const p = sphere(
          0.07,
          matte('#f6c23c'),
          Math.cos(a) * 0.19,
          1.72 * s + Math.sin(a) * 0.19,
          0.04,
          1.5,
          0.62,
          0.4,
          8,
        );
        p.rotation.z = a;
        f.add(p);
      }
      placeAt(T, f, -11 + i * 0.62, 0, -5.6 - (i % 2) * 0.25, 0.1);
    }
  }
  if (n === 4) {
    const w = group(
      coneModel(0.5, 2.6, matte('#fffaf0'), 0, 1.3, 0, 12),
      sphere(0.09, matte('#d9433a'), 0, 2.45, 0.3),
    );
    const f = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const b = group(
        roundedBox(0.22, 1.1, 0.03, 0.01, matte(['#e98f6a', '#f6c86a', '#8ec9cf', '#c9b6e8'][i]), 0, 0.62, 0),
      );
      b.rotation.z = i * HALF_PI;
      f.add(b);
    }
    f.position.set(0, 2.45, 0.34);
    w.add(f);
    placeAt(T, w, 11.2, 0, -5.6, -0.4);
    OUTINGS.farm.mill = f;
  }
  if (n === 5) {
    const m = glossy('#e0b040', 0.25);
    const r = group(
      cylinder(0.015, 0.015, 0.6, m, 0, 0.3, 0, 8),
      roundedBox(0.6, 0.02, 0.02, 0.005, m, 0, 0.4, 0),
      sphere(0.11, m, 0, 0.72, 0, 0.5, 0.8, 1.1, 14),
      sphere(0.06, m, 0, 0.85, 0.1, 0.6, 1, 1, 12),
      coneModel(0.02, 0.05, m, 0, 0.85, 0.17, 8),
      sphere(0.08, m, 0, 0.82, -0.12, 0.3, 1.3, 0.7, 10),
    );
    placeAt(T, r, 4.2, 4.28, -6.6, 1.2);
  }
  T.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
    }
  });
  g.add(T);
  return T;
}

/** Runs once at start-up, in the order listed in app/features.js. */
function extendMk(base) {
  return function (g) {
    base.call(this, g);
    const rm = []; /* clear the old far fence, scarecrow and rows: they move out to the new fields */
    g.children.forEach((o) => {
      if (
        o.isGroup &&
        ((Math.abs(o.position.x - 7.4) < 0.2 && o.position.z > -2) ||
          (o.position.x < -8.8 && o.position.x > -12 && o.position.z > -8 && o.position.z < -4.2))
      ) {
        rm.push(o);
      }
    });
    rm.forEach((o) => g.remove(o));
    const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.5), dirtMaterial(12.5));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.013, 1.35);
    road.renderOrder = 1;
    road.receiveShadow = true;
    g.add(road);
    placeAt(g, fence(7.4, -3.6, 12, -3.6), 9.7, 0, -3.6);
    for (const q of [
      [-11.4, -2.95, -6.9, -2.95],
      [-11.4, -2.95, -11.4, -5.2],
    ]) {
      placeAt(g, fence(...q), (q[0] + q[2]) / 2, 0, (q[1] + q[3]) / 2, -Math.atan2(q[3] - q[1], q[2] - q[0]));
    }
    /* vegetable field and its scarecrow */
    for (let r = 0; r < 3; r++) {
      const z = -3.45 - r * 0.62;
      placeAt(
        g,
        roundedBox(3.9, 0.1, 0.4, 0.05, matte(season.isWinter ? '#d9e2ec' : '#7f573a'), 0, 0.03, 0),
        -9.1,
        0,
        z,
      );
      if (!season.isWinter) {
        for (let i = 0; i < 9; i++) {
          const x = -10.8 + i * 0.425;
          if (r === 0) {
            placeAt(
              g,
              group(
                sphere(0.13, fabric(i % 2 ? '#8fc067' : '#a5d37b'), 0, 0.12, 0, 1.15, 0.85, 1.15, 12),
                sphere(0.09, fabric('#c3e59a'), 0, 0.17, 0, 1, 0.8, 1, 10),
              ),
              x,
              0.03,
              z,
            );
          } else if (r === 1) {
            const p = group(coneModel(0.05, 0.1, matte('#f08a3c'), 0, 0.06, 0, 10));
            p.children[0].rotation.x = 0;
            for (let k = 0; k < 5; k++) {
              const l = cylinder(0.006, 0.004, 0.22, matte('#6fae52'), (k - 2) * 0.02, 0.18, 0, 5);
              l.rotation.z = -(k - 2) * 0.22;
              p.add(l);
            }
            placeAt(g, p, x, 0.03, z);
          } else {
            const s = 0.13 + (i % 3) * 0.03;
            const p = new THREE.Group();
            for (let k = 0; k < 8; k++) {
              p.add(
                sphere(
                  s * 0.62,
                  matte(k % 2 ? '#ec8436' : '#f0954a'),
                  Math.cos(k * 0.785) * s * 0.42,
                  s * 0.6,
                  Math.sin(k * 0.785) * s * 0.42,
                  0.8,
                  1,
                  0.8,
                  10,
                ),
              );
            }
            p.add(cylinder(0.013, 0.018, 0.08, matte('#6f8f4a'), 0, s * 1.3, 0, 6));
            if (i % 2 === 0) {
              placeAt(g, p, x, 0.05, z);
            }
          }
        }
      }
    }
    const o1 = wood('#8a6242');
    const sc = group(
      cylinder(0.035, 0.035, 1.6, o1, 0, 0.8, 0, 8),
      (() => {
        const c = cylinder(0.028, 0.028, 1.25, o1, 0, 1.12, 0, 8);
        c.rotation.z = HALF_PI;
        return c;
      })(),
      roundedBox(0.42, 0.5, 0.24, 0.1, fabric('#6fa0cf'), 0, 1, 0),
      roundedBox(0.95, 0.15, 0.17, 0.07, fabric('#e98f6a'), 0, 1.15, 0),
      sphere(0.19, fabric('#f0d09a'), 0, 1.47, 0, 1, 1, 0.95, 18),
      cylinder(0.34, 0.36, 0.03, fabric('#e0b04a'), 0, 1.6, 0, 26),
      sphere(0.18, fabric('#e0b04a'), 0, 1.63, 0, 1, 0.85, 1),
      roundedBox(0.12, 0.12, 0.01, 0.005, fabric('#f6c86a'), 0.1, 0.9, 0.125),
      sphere(0.03, matte('#f3a79a'), -0.1, 1.43, 0.155, 1, 0.7, 0.4, 8),
      sphere(0.03, matte('#f3a79a'), 0.1, 1.43, 0.155, 1, 0.7, 0.4, 8),
    );
    for (const s of [-1, 1]) {
      sc.add(sphere(0.022, matte('#2b2320'), s * 0.065, 1.5, 0.172, 1, 1.2, 0.6, 10));
    }
    const sm = torus(0.05, 0.007, matte('#8a4a3a'), 0, 1.43, 0.178, 2.4);
    sm.rotation.z = Math.PI + 0.37;
    sc.add(sm);
    placeAt(g, sc, -9.1, 0, -3.1, 0.05);
    this.scare = sc;
    /* the orchard */
    const L = season.index === 0 ? ['#f7b6cb', '#fbd0de', '#a4d684', '#f7b6cb'] : treePalette();
    for (const [x, z, s] of [
      [6.5, -3.25, 0.92],
      [8.1, -3.15, 1],
      [9.7, -3.3, 0.94],
    ]) {
      const t = leafTree(s, L);
      if (!season.isWinter) {
        for (let i = 0; i < 13; i++) {
          const a = i * 2.4;
          const y = 2.2 + ((i * 5) % 7) * 0.17;
          t.add(
            sphere(
              0.075,
              matte(i % 4 ? '#e0453a' : '#f0c14e'),
              Math.cos(a) * 0.86 * s,
              y * s,
              (0.35 + Math.abs(Math.sin(a)) * 0.6) * s,
              1,
              1,
              1,
              10,
            ),
          );
        }
      }
      placeAt(g, t, x, 0, z, 0.2);
    }
    const bk = group(
      cylinder(0.27, 0.21, 0.26, fabric('#c9964e'), 0, 0.13, 0, 20),
      flatRing(0.27, 0.022, fabric('#b07f3c'), 0.26),
    );
    for (let i = 0; i < 6; i++) {
      bk.add(
        sphere(
          0.075,
          matte(i % 3 ? '#e0453a' : '#f0c14e'),
          Math.cos(i * 1.05) * 0.13,
          0.25,
          Math.sin(i * 1.05) * 0.13,
          1,
          1,
          1,
          10,
        ),
      );
    }
    placeAt(g, bk, 5.75, 0, -1.55);
    this.bask = bk;
    /* the duck pond */
    const w = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 44),
      new THREE.MeshStandardMaterial({
        color: season.isWinter ? '#cfe3ee' : '#4fa6c2',
        roughness: 0.1,
        envMapIntensity: 0.7,
      }),
    );
    w.rotation.x = -Math.PI / 2;
    w.scale.y = 0.56;
    w.position.set(9.2, 0.02, 0.35);
    w.renderOrder = 2;
    g.add(w);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      placeAt(
        g,
        ROCK_COLORS(randomBetween(0.14, 0.08), pick(['#b9b2a6', '#a49c90']), 0.65),
        9.2 + Math.cos(a) * 1.2,
        0.01,
        0.35 + Math.sin(a) * 0.69,
        a,
      );
    }
    if (!season.isWinter) {
      for (const [x, z] of [
        [8.75, 0.55],
        [9.75, 0.2],
        [9.5, 0.65],
      ]) {
        g.add(cylinder(0.12, 0.12, 0.012, matte('#6fae62'), x, 0.03, z, 16));
        const f = flowerModel('#f7b3c8', 0.045);
        f.rotation.x = -1.2;
        f.position.set(x + 0.04, 0.06, z);
        g.add(f);
      }
      for (let i = 0; i < 9; i++) {
        g.add(
          cylinder(0.009, 0.011, 0.62, matte('#6f9a4f'), 10.35 + (i % 3) * 0.07, 0.3, 0.05 + i * 0.075, 5),
          cylinder(0.024, 0.024, 0.13, matte('#7a4f30'), 10.35 + (i % 3) * 0.07, 0.62, 0.05 + i * 0.075, 8),
        );
      }
    }
    /* chore board, milk cans, bee hives */
    placeAt(
      g,
      group(
        cylinder(0.045, 0.055, 1.2, o1, -0.36, 0.6, 0, 10),
        cylinder(0.045, 0.055, 1.2, o1, 0.36, 0.6, 0, 10),
        roundedBox(0.92, 0.62, 0.05, 0.02, wood('#c98d58'), 0, 0.88, 0),
        (() => {
          const m = new THREE.Mesh(
            new THREE.PlaneGeometry(0.8, 0.5),
            matte('#fff', {
              map: canvasTexture(256, 160, (x) => {
                x.fillStyle = '#fffaf0';
                x.fillRect(0, 0, 256, 160);
                x.fillStyle = '#4a2f1c';
                x.font = '800 34px Inter,sans-serif';
                x.fillText('Chores', 18, 40);
                for (let i = 0; i < 4; i++) {
                  x.strokeStyle = '#c4573a';
                  x.lineWidth = 4;
                  x.strokeRect(20, 56 + i * 25, 14, 14);
                  x.fillStyle = '#c9b496';
                  x.fillRect(46, 60 + i * 25, 150 - ((i * 37) % 50), 7);
                }
              }),
            }),
          );
          m.position.set(0, 0.88, 0.031);
          return m;
        })(),
        (() => {
          const r = roundedBox(1.1, 0.05, 0.3, 0.02, wood('#c4473a'), 0, 1.24, 0);
          return r;
        })(),
      ),
      -2.35,
      0,
      -2.72,
      0.12,
    );
    for (const [x, z] of [
      [2.35, -3.55],
      [2.62, -3.62],
    ]) {
      placeAt(
        g,
        group(
          cylinder(0.11, 0.13, 0.3, glossy('#cfd6da', 0.3), 0, 0.15, 0, 18),
          cylinder(0.07, 0.11, 0.08, glossy('#cfd6da', 0.3), 0, 0.34, 0, 18),
          cylinder(0.085, 0.085, 0.03, glossy('#b9c2c8', 0.3), 0, 0.4, 0, 18),
        ),
        x,
        0,
        z,
      );
    }
    for (const [x, c] of [
      [-7.6, '#f6d27a'],
      [-7.05, '#9ccfd6'],
    ]) {
      placeAt(
        g,
        group(
          roundedBox(0.36, 0.2, 0.32, 0.02, matte(c), 0, 0.24, 0),
          roundedBox(0.36, 0.2, 0.32, 0.02, matte('#fffaf0'), 0, 0.44, 0),
          roundedBox(0.42, 0.05, 0.38, 0.02, matte('#c98d58'), 0, 0.57, 0),
          roundedBox(0.16, 0.025, 0.02, 0.005, matte('#4a2f1c'), 0, 0.17, 0.165),
        ),
        x,
        0,
        -6.1,
      );
    }
    const add = (k, o, x, z, ry, e = {}) => {
      placeAt(g, o, x, 0, z, ry);
      const c = {
        k,
        o,
        x,
        z,
        p: randomBetween(6),
        t: randomBetween(3),
        ...e,
      };
      this.crit.push(c);
      return c;
    };
    add('calf', cowModel(true), -1.15, -4.6, 0.7, {
      baby: 1,
    });
    for (let i = 0; i < 2; i++) {
      add('piglet', pigModel(true), -3.9 + i * 0.7, 0.5, i * 2, {
        baby: 1,
        f: i,
      });
    }
    add('duckA', duckModel('m'), 9, 0.3, 1);
    add('duckA', duckModel('f'), 9.6, 0.45, 2);
    {
      const c = this.fl[4];
      g.remove(c.o);
      c.o = sheepModel('#fffaf0', 'cream', true);
      placeAt(g, c.o, c.x, 0, c.z, 1);
      c.baby = 1;
    }
    for (let i = 0; i < Math.min(6, (savedGame.fm && savedGame.fm.n) || 0); i++) {
      farmGift(g, i);
    }
    if (!season.isWinter) {
      for (let i = 0; i < 34; i++) {
        const x = randomBetween(11, -11);
        const z = pick([randomBetween(-2.7, -2.95), randomBetween(3.6, 2.7)]);
        const f = flowerModel(pick(['#fffaf0', '#f6c544', '#f29ab0', '#b79be8']), randomBetween(0.05, 0.032));
        const s = group(cylinder(0.006, 0.007, 0.13, matte('#5f9e4b'), 0, 0.06, 0, 5), f);
        f.position.y = 0.13;
        f.rotation.x = -0.7;
        placeAt(g, s, x, 0, z);
      }
    }
  };
}

function extendUpdateCritters(base) {
  return function (dt) {
    base(dt);
    if (session.place !== 'yard' || session.outingKey !== 'farm') {
      return;
    }
    const O = OUTINGS.farm;
    if (!O.g) {
      return;
    }
    if (O.mill) {
      O.mill.rotation.z -= dt * 1.1;
    }
    const pig = O.crit.find((c) => c.k === 'pig');
    for (const c of O.crit) {
      const o = c.o;
      const u = o.userData;
      if (c.own) {
        continue;
      }
      if (c.k === 'calf') {
        c.t -= dt;
        if (c.t < 0) {
          c.t = randomBetween(8, 3);
          c.tx = -1.05 + randomBetween(0.5, -0.4);
          c.tz = -4.75 + randomBetween(0.35, -0.4);
        }
        if (c.tx != null && strollTo(c, dt, 0.45, c.tx, c.tz)) {
          c.tx = null;
        }
        u.head.rotation.x = lerp(
          u.head.rotation.x,
          c.tx == null ? 0.5 + Math.sin(clock.now * 1.2 + c.p) * 0.3 : 0,
          ease(2, dt),
        );
        u.tail2.rotation.z = Math.sin(clock.now * 3) * 0.35;
      } else if (c.k === 'piglet') {
        const w = pig.o.position;
        const a = clock.now * 0.25 + c.f * 3.1;
        const tx = clamp(w.x + Math.cos(a) * 0.62, -4.6, -2.6);
        const tz = clamp(w.z + Math.sin(a) * 0.42 + 0.15, -0.4, 1.05);
        strollTo(c, dt, Math.hypot(tx - o.position.x, tz - o.position.z) > 0.5 ? 1.1 : 0.3, tx, tz);
      } else if (c.k === 'duckA') {
        const a = clock.now * 0.16 + c.p;
        const x = 9.2 + Math.cos(a) * 0.68;
        const z = 0.35 + Math.sin(a) * 0.3;
        faceVisitor(o, Math.atan2(-Math.sin(a) * 0.68, Math.cos(a) * 0.3), dt, 3);
        o.position.x = x;
        o.position.z = z;
        o.position.y = -0.035 + Math.sin(clock.now * 2 + c.p) * 0.006;
      }
    }
  };
}

function extendTapWorld(base) {
  return function () {
    const r = base();
    if (r && taps.openSpot && taps.openSpot.c) {
      const c = taps.openSpot.c;
      const k =
        {
          calf: 'cow',
          piglet: 'pig',
          chick: null,
          duckA: null,
        }[c.k] ?? c.k;
      if (VOICE_CLIPS[k]) {
        animalSpeak(k, c, k === 'hen' || k === 'pig' ? 2 : 1, 0.9);
      }
      emitParticles(
        'heart',
        c.o.position.clone().add(vec3(0, c.k === 'cow' ? 1.35 : c.k === 'deer' ? 1.15 : 0.55, 0.1)),
        2,
        {
          z: 0.14,
        },
      );
      c.lk = clock.now + 4;
    }
    return r;
  };
}

export function setup() {
  Object.assign(OUTINGS.farm, {
    d: 'A big farm with a chore list, fuzzy animals, an orchard and a duck pond',
    grassReach: 12.5,
    b: {
      x0: -10.9,
      x1: 10.9,
      z0: -2.5,
      z1: 2.5,
    },
  });
  OUTINGS.farm.obs.push([9.2, 0.35, 0, 2.5, 1.35], [-2.35, -2.7, 0, 0.9, 0.5]);
  extendMethod(OUTINGS.farm, 'mk', extendMk);
  /* babies trot after their mothers, ducks paddle about */
  updateCritters.extend(extendUpdateCritters);
  /* say hello: tap an animal and it answers. Otherwise they keep it down */
  tapWorld.extend(extendTapWorld);
  Object.assign(FARM_ANIMAL_NAMES, {
    calf: ['Calf', 'cowm', 'Say hello'],
    piglet: ['Piglet', 'mud', 'Join the mud'],
    duckA: ['Duck', 'dlings', 'Round up the ducklings'],
  });
  SPOTS_BY_PLACE.farm = ((f0) => () => [
    ...f0().filter((s) => s.n !== 'Pumpkin cart' || 1),
    {
      n: 'Chore board',
      h: [[-2.35, 0.9, -2.72, 0.5]],
      x: -2.35,
      z: -2.5,
      a: [
        ['See the chores', 2, () => openChores()],
        ['Sniff it', 2, startsSpotAction('sniffO')],
      ],
    },
    {
      n: 'Apple trees',
      h: [
        [6.5, 1.2, -3.25, 0.6],
        [8.1, 1.2, -3.15, 0.6],
        [9.7, 1.2, -3.3, 0.6],
        [8.1, 2.6, -3.1, 1],
      ],
      x: 7.6,
      z: -2.6,
      a: [
        ['Catch the apples', 2, startsActivity('apples')],
        ['Sniff about', 2, startsSpotAction('sniffO')],
        ['Look for birds', 2, startsSpotAction('lookup')],
      ],
    },
    {
      n: 'Duck pond',
      h: [[9.2, 0.05, 0.35, 0.9]],
      x: 8.2,
      z: 1.1,
      a: [
        ['Round up the ducklings', 2, startsActivity('dlings')],
        ['Watch the ducks', 2, startsSpotAction('watchO')],
        ['Have a drink', 2, startsSpotAction('sip')],
      ],
    },
    {
      n: 'Vegetable field',
      h: [
        [-10, 0.3, -3.6, 0.6],
        [-9.1, 0.8, -3.2, 0.7],
        [-8, 0.3, -3.6, 0.6],
      ],
      x: -9.1,
      z: -2.6,
      a: [
        ['Shoo the crows', 2, startsActivity('crows')],
        ['Sniff the carrots', 2, startsSpotAction('sniffO')],
        ['Guard it', 0, startsSpotAction('guardO')],
      ],
    },
  ])(SPOTS_BY_PLACE.farm);
}
