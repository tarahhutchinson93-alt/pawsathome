/**
 * Places to go
 */
import * as THREE from 'three';
import { buildSandcastle } from '../activities/beach/build-sandcastle.js';
import { chaseWaves } from '../activities/beach/chase-waves.js';
import { followCrab } from '../activities/beach/follow-crab.js';
import { goSwimming } from '../activities/beach/go-swimming.js';
import { ACTIVITIES } from '../activities/home/base-activities.js';
import { readTheNews } from '../activities/park/read-the-news.js';
import { runLaps } from '../activities/park/run-laps.js';
import { balanceOnLog } from '../activities/woods/balance-on-log.js';
import { chaseSquirrel } from '../activities/woods/chase-squirrel.js';
import { followTrail } from '../activities/woods/follow-trail.js';
import { watchDucks } from '../activities/woods/watch-ducks.js';
import { sound } from '../audio/sound-effects.js';
import { extensible } from '../core/extensible.js';
import { clamp, lerp, pick, randomBetween, smoothstep, vec3 } from '../core/helpers.js';
import { HALF_PI, PI, TAU, chance, seconds } from '../core/units.js';
import { crabModel, duckModel, squirrelModel } from '../creatures/small-wildlife.js';
import { matte } from '../engine/materials.js';
import { emitParticles } from '../engine/particles.js';
import { IS_NIGHT, canvasTexture, grassPalette, placeAt, scene, treePalette } from '../engine/renderer.js';
import { cylinder, extrude, group, roundedBox, sphere, starShape } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { changeNeed, pets } from '../game/session.js';
import { petsHere } from '../house/travel.js';
import { setStatus, slumber } from '../pets/behavior/furniture-use.js';
import { freeSpot } from '../pets/movement/personal-space.js';
import { ensureNature } from '../pets/personality/nature.js';
import { Pet } from '../pets/pet.js';
import { holdPose, stopPetScript, untilStill, walkTo } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { props } from '../state/props.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';
import { drawTray } from '../ui/toolbar.js';
import { flowerModel } from '../wardrobe/base-items.js';

export let OUTINGS;
export const guests = [];

export const REGULARS = [
  {
    id: 'gRex',
    breed: 'pitbull',
    name: 'Rex',
    age: 40,
  },
  {
    id: 'gBella',
    breed: 'cocker',
    name: 'Bella',
    age: 26,
  },
  {
    id: 'gZiggy',
    breed: 'mix:husky:corgi:3',
    name: 'Ziggy',
    age: 18,
  },
  {
    id: 'gDuke',
    breed: 'dalmatian',
    name: 'Duke',
    age: 60,
  },
  {
    id: 'gPeach',
    breed: 'poodle',
    name: 'Peach',
    age: 30,
  },
  {
    id: 'gMoose',
    breed: 'lab',
    name: 'Moose',
    age: 110,
  },
];

export const speckledTexture = (c0, cs, n = 900, rx = 12) =>
  canvasTexture(
    256,
    256,
    (x) => {
      x.fillStyle = c0;
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < n; i++) {
        x.fillStyle = cs[i % cs.length];
        x.globalAlpha = 0.55;
        x.fillRect(randomBetween(256), randomBetween(256), randomBetween(3, 1), randomBetween(7, 1));
      }
    },
    rx,
    rx,
  );

export const groundDisc = (g, t) => {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(34, 56),
    matte('#fff', {
      map: t,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  g.add(m);
  return m;
};

export const leafTree = (s, cs) => {
  const caps = season.isWinter;
  const t = group(cylinder(0.16 * s, 0.25 * s, 1.9 * s, wood('#8f6240'), 0, 0.95 * s, 0));
  for (const [a, b, c, r] of [
    [0, 2.6, 0, 0.95],
    [-0.7, 2.15, 0.15, 0.68],
    [0.7, 2.2, 0.1, 0.7],
    [0.15, 3.25, -0.05, 0.66],
    [-0.35, 2.9, 0.3, 0.55],
    [0.45, 2.75, 0.35, 0.52],
  ]) {
    t.add(
      sphere(
        r * s,
        fabric(cs[((a * 10 + b * 7) | 0) % cs.length < 0 ? 0 : (Math.abs(a * 10 + b * 7) | 0) % cs.length]),
        a * s,
        b * s,
        c * s,
        1,
        0.9,
        1,
        18,
      ),
    );
  }
  if (caps) {
    for (const [a, b, c, r] of [
      [0, 2.6, 0, 0.95],
      [-0.7, 2.15, 0.15, 0.68],
      [0.7, 2.2, 0.1, 0.7],
      [0.15, 3.25, -0.05, 0.66],
    ]) {
      t.add(sphere(r * s * 0.93, fabric('#fbfdff'), a * s, (b + 0.17) * s, c * s, 1, 0.9, 1, 16));
    }
  }
  return t;
};

export const pineTree = (s, c = '#4f8468') => {
  const t = group(cylinder(0.13 * s, 0.2 * s, 1.1 * s, wood('#7a5238'), 0, 0.55 * s, 0));
  for (let i = 0; i < 4; i++) {
    const k = new THREE.Mesh(new THREE.ConeGeometry((1.05 - 0.21 * i) * s, 1.15 * s, 16), fabric(c));
    k.position.y = (1.35 + i * 0.62) * s;
    t.add(k);
    if (season.isWinter) {
      const w = new THREE.Mesh(new THREE.ConeGeometry((0.62 - 0.13 * i) * s, 0.7 * s, 16), fabric('#fbfdff'));
      w.position.y = (1.61 + i * 0.62) * s;
      t.add(w);
    }
  }
  return t;
};

export const parkBench = () => {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    g.add(roundedBox(1.7, 0.05, 0.14, 0.02, wood('#b57743'), 0, 0.46, -0.16 + i * 0.16));
  }
  for (let i = 0; i < 2; i++) {
    g.add(roundedBox(1.7, 0.13, 0.04, 0.02, wood('#b57743'), 0, 0.68 + i * 0.18, -0.26));
  }
  for (const x of [-0.7, 0.7]) {
    g.add(
      roundedBox(0.06, 0.46, 0.44, 0.02, matte('#4a5560'), x, 0.23, 0),
      roundedBox(0.05, 0.5, 0.05, 0.02, matte('#4a5560'), x, 0.68, -0.29),
    );
  }
  return g;
};

export /* the regulars: other people's dogs you can befriend */
function dropGuests() {
  for (const g of [...guests]) {
    stopPetScript(g);
    g.remove();
    const i = pets.indexOf(g);
    if (i >= 0) {
      pets.splice(i, 1);
    }
  }
  guests.length = 0;
  if (props.ball.by && props.ball.by.isVisitor) {
    props.ball.by = null;
    props.ball.on = false;
  }
}

export const inviteGuests = extensible(function () {
  const n =
    session.outingKey === 'park'
      ? 3
      : session.outingKey === 'beach' || session.outingKey === 'farm' || session.outingKey === 'hike'
        ? 1
        : 0;
  if (!n || session.place !== 'yard' || guests.length) {
    return;
  }
  const day = Math.floor(Date.now() / 864e5);
  for (let i = 0; i < n; i++) {
    const d = JSON.parse(
      JSON.stringify(
        session.outingKey === 'farm'
          ? REGULARS[6]
          : session.outingKey === 'hike'
            ? REGULARS[7]
            : REGULARS[(day * 2 + i + (session.outingKey === 'beach' ? 4 : 0)) % 6],
      ),
    );
    Object.assign(d, {
      food: 90,
      water: 90,
      clean: 85,
      joy: 75,
      energy: 95,
      wear: {
        neck: {
          id: i % 2 ? 'bandana' : 'bell',
          c: i % 3,
        },
      },
      tr: {},
      loc: session.outingKey,
    });
    ensureNature(d);
    d.per.social = 0.9;
    d.per.play = 0.8;
    const pet = new Pet(d);
    pet.isVisitor = true;
    pet.loc = session.outingKey;
    pet.lab = '';
    scene.add(pet.root);
    const q = freeSpot(pet, randomBetween(4, -4), randomBetween(1.4, -1.6));
    pet.pos.set(q[0], 0, q[1]);
    pet.yaw = pet.wantYaw = randomBetween(3, -3);
    pet.ground();
    pet.set('idle', {
      t: randomBetween(4, 1.5),
    });
    pets.push(pet);
    guests.push(pet);
  }
  drawTray();
});

export const updateCritters = extensible(function (dt) {
  if (session.place !== 'yard') {
    return;
  }
  const O = OUTINGS[session.outingKey];
  if (!O.g) {
    return;
  }
  if (O.sea) {
    const p = O.sea.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      p.setZ(
        i,
        0.012 +
          (0.12 + Math.sin(x * 0.7 + clock.now * 1.1) * 0.05 + Math.sin(y * 1.1 - clock.now * 1.6) * 0.07) *
            clamp((13 - y) / 5, 0, 1),
      );
    }
    p.needsUpdate = true;
    O.sea.geometry.computeVertexNormals();
    const t = Math.sin(clock.now * 0.9);
    const f = O.foam.geometry.attributes.position;
    for (let i = 0; i < f.count; i++) {
      const x = f.getX(i);
      const top = i < f.count / 2;
      f.setY(
        i,
        (top ? -0.1 : 0.1) * -1 * (1 + 0.3 * Math.sin(x * 3 + clock.now)) +
          Math.sin(x * 1.1 + clock.now * 0.5) * 0.14,
      );
    }
    f.needsUpdate = true;
    O.foam.position.z = -3.25 + t * 0.42;
    O.foam.material.opacity = 0.5 + 0.4 * Math.max(0, -Math.cos(clock.now * 0.9 + 1));
    O.sea.position.z = -16.25 + t * 0.42;
    O.boat.position.x = 6 + Math.sin(clock.now * 0.07) * 5;
    O.boat.rotation.z = Math.sin(clock.now * 0.8) * 0.05;
  }
  for (const c of O.crit) {
    c.t -= dt;
    const o = c.o;
    if (c.k === 'duck') {
      if (c.t > 0) {
        const k = 1 - c.t / 5;
        const h = Math.sin(k * PI);
        o.position.set(c.x + Math.sin(k * TAU) * 3.4, -0.04 + h * 2.2, c.z - Math.sin(k * PI) * 3);
        o.rotation.y = k * TAU + 1.6;
        for (const [i, w] of o.userData.w.entries()) {
          w.rotation.z = (i ? 1 : -1) * Math.sin(clock.now * 26) * 0.9;
        }
      } else {
        o.position.set(
          c.x + Math.sin(clock.now * 0.3 + c.p) * 0.4,
          -0.048 + Math.sin(clock.now * 2 + c.p) * 0.008,
          c.z + Math.cos(clock.now * 0.23 + c.p) * 0.2,
        );
        o.rotation.y = Math.sin(clock.now * 0.3 + c.p) * 1.6 + c.p;
        for (const w of o.userData.w) {
          w.rotation.z = 0;
        }
      }
    } else if (c.k === 'crab') {
      let n = 9;
      for (const p of petsHere()) {
        n = Math.min(n, Math.hypot(p.pos.x - o.position.x, p.pos.z - o.position.z));
      }
      if (chance(dt * 0.5)) {
        c.v *= -1;
      }
      o.position.x += c.v * dt * (n < 1.3 ? 1.5 : 0.25) * (Math.sin(clock.now * 2) > -0.3 || n < 1.3 ? 1 : 0);
      if (Math.abs(o.position.x) > 4.6) {
        c.v = -Math.sign(o.position.x);
      }
      o.position.y = Math.abs(Math.sin(clock.now * (n < 1.3 ? 22 : 9))) * 0.015;
      o.rotation.y = Math.sin(clock.now * 3) * 0.1;
    } else if (c.k === 'sq') {
      if (c.t > 0) {
        const k = 1 - c.t / 6;
        o.visible = k > 0.92 || k < 0.16;
        const u = k < 0.5 ? smoothstep(0, 0.16, k) : 1 - smoothstep(0.92, 1, k);
        o.position.set(
          lerp(c.x, c.x > 0 ? 4.2 : -6.2, u),
          c.y + (k < 0.5 ? Math.sin(u * 9) * 0.1 : 0) + u * 1.2,
          lerp(c.z, c.x > 0 ? -2.5 : -3.1, u),
        );
        o.rotation.y = c.x > 0 ? 1.6 : -1.6;
      } else {
        o.visible = true;
        o.position.set(c.x, c.y, c.z);
        o.rotation.y = Math.sin(clock.now * 0.4 + c.p) * 1.2;
        o.rotation.x = Math.max(0, Math.sin(clock.now * 1.7 + c.p)) * 0.2;
      }
    }
  }
});

export const wetShake = (p) => {
  p.shake = 1.1;
  holdPose(p, 'stand');
};

/** Runs once at start-up, in the order listed in app/features.js. */
const moreActivities = {
  news: readTheNews,
  ducks: watchDucks,
  laps: runLaps,
  swim: goSwimming,
  waves: chaseWaves,
  castle: buildSandcastle,
  crab: followCrab,
  *towel(pet) {
    walkTo(pet, -3.45, -0.55);
    yield untilStill(pet);
    pet.wantYaw = 0.4;
    yield seconds(0.4);
    yield* slumber(pet, randomBetween(26, 18), 0.45);
  },
  trail: followTrail,
  log: balanceOnLog,
  squirrel: chaseSquirrel,
  *stream(p) {
    walkTo(p, -0.3, -2.55);
    yield untilStill(p);
    setStatus(p, 'having a drink');
    holdPose(p, 'eat', Math.PI, null);
    for (let i = 0; i < 8; i++) {
      sound.splash();
      changeNeed(p, 'water', 8);
      emitParticles('drop', vec3(p.pos.x, 0.12, p.pos.z - 0.7), 1, {
        z: 0.06,
        g: 3,
      });
      yield seconds(0.45);
    }
    holdPose(p, 'sit', 0);
    yield seconds(1);
  },
};

export function setup() {
  /* small wild neighbors */
  OUTINGS = {
    yard: {
      n: 'Garden',
      hi: 'Fresh air! What next?',
      b: {
        x0: -4.7,
        x1: 4.7,
        z0: -2.75,
        z1: 2.4,
      },
      get obs() {
        return [
          [4.5, -2.75, -0.45, 1.5, 1.35],
          [-4.7, -2.8, 0.3, 1, 0.6],
        ];
      },
    },
    park: {
      n: 'Dog park',
      d: 'Friendly regulars, a duck pond and room to run',
      hi: 'The dog park! Some of the regulars are here today.',
      sky: IS_NIGHT ? '#54599a' : '#a9d8f0',
      fog: 12,
      far: 36,
      b: {
        x0: -5.8,
        x1: 5.8,
        z0: -2.9,
        z1: 2.4,
      },
      obs: [
        [4.6, -3.5, 0, 3.4, 2],
        [-4.4, -3.1, 0.2, 1.9, 0.6],
        [-2.2, -2.75, 0, 0.4, 0.4],
        [1.1, -3.4, 0, 0.9, 0.8],
      ],
      crit: [],
      mk(g) {
        const G4 = grassPalette();
        groundDisc(g, speckledTexture(G4[0], G4.slice(1)));
        const p = new THREE.Mesh(
          new THREE.RingGeometry(8.2, 9.5, 60, 1, 0.5, 2.2),
          matte('#fff', {
            map: speckledTexture('#e2cda4', ['#d4bd92', '#ecdab6'], 700, 3),
          }),
        );
        p.rotation.x = -Math.PI / 2;
        p.position.set(0, 0.012, 4.6);
        p.receiveShadow = true;
        g.add(p);
        const w = new THREE.Mesh(
          new THREE.CircleGeometry(1.75, 40),
          new THREE.MeshStandardMaterial({
            color: '#5fb0cf',
            roughness: 0.12,
            envMapIntensity: 0.9,
          }),
        );
        w.rotation.x = -Math.PI / 2;
        w.scale.y = 0.6;
        w.position.set(4.6, 0.02, -3.6);
        g.add(w);
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * TAU;
          placeAt(
            g,
            sphere(
              randomBetween(0.2, 0.12),
              matte(pick(['#b9b2a6', '#a49c90', '#cbc4b8'])),
              0,
              0,
              0,
              1.2,
              0.6,
              1,
              10,
            ),
            4.6 + Math.cos(a) * 1.85,
            0.03,
            -3.6 + Math.sin(a) * 1.14,
          );
        }
        for (let i = 0; i < 9; i++) {
          const r = cylinder(
            0.012,
            0.016,
            randomBetween(0.75, 0.45),
            matte('#6f9a4b'),
            randomBetween(5.9, 5.3),
            0.28,
            randomBetween(-3.9, -4.4),
            6,
          );
          r.rotation.z = randomBetween(0.12, -0.12);
          g.add(r);
        }
        placeAt(g, parkBench(), -4.4, 0, -3.1, 0.2);
        const h = matte('#d9433a');
        placeAt(
          g,
          group(
            cylinder(0.13, 0.15, 0.42, h, 0, 0.21, 0),
            sphere(0.135, h, 0, 0.43, 0, 1, 0.7, 1),
            cylinder(0.05, 0.05, 0.36, h, 0, 0.28, 0, 12),
            cylinder(0.17, 0.17, 0.05, h, 0, 0.03, 0),
            sphere(0.04, matte('#f6c544'), 0, 0.54, 0),
          ),
          -2.2,
          0,
          -2.75,
        ).children[2].rotation.z = HALF_PI;
        const L = treePalette();
        for (const [x, z, s] of [
          [1.1, -3.7, 1.05],
          [-6.6, -5.4, 1.35],
          [-3.2, -7, 1.2],
          [2.6, -7.6, 1.4],
          [6.9, -6.6, 1.25],
          [-9, -7.5, 1.4],
          [9.8, -6, 1.5],
          [-0.6, -9.5, 1.5],
        ]) {
          placeAt(g, leafTree(s, L), x, 0, z, x);
        }
        for (let i = 0; i < 24; i++) {
          placeAt(
            g,
            sphere(randomBetween(0.5, 0.36), fabric(pick(L)), 0, 0.3, 0, 1.25, 0.9, 1, 14),
            -11.5 + i * 1,
            0,
            -9.6 + Math.sin(i) * 0.4,
          );
        }
        if (!season.isWinter) {
          for (let i = 0; i < 30; i++) {
            const f = flowerModel(pick(['#fff', '#ffe28a', '#f7b3c8']), 0.05);
            const x = randomBetween(8, -8);
            const z = randomBetween(-3.4, -6);
            if (Math.hypot(x - 4.6, (z + 3.6) * 1.6) < 2.3) {
              continue;
            }
            f.rotation.x = -1.2;
            f.position.set(x, 0.09, z);
            g.add(f);
          }
        }
        for (const [x, z] of [
          [-1, -6.1],
          [5.6, -7],
        ]) {
          const m = matte('#4a5560');
          placeAt(
            g,
            group(
              cylinder(0.05, 0.07, 2.7, m, 0, 1.35, 0, 12),
              sphere(
                0.17,
                new THREE.MeshBasicMaterial({
                  color: '#fff3cf',
                }),
                0,
                2.82,
                0,
              ),
            ),
            x,
            0,
            z,
          );
        }
        for (let i = 0; i < 4; i++) {
          const d = duckModel(i % 2 ? 'f' : 'm');
          placeAt(g, d, 4.1 + i * 0.42, 0.0, -3.4 - (i % 2) * 0.45);
          this.crit.push({
            k: 'duck',
            o: d,
            x: 4.1 + i * 0.42,
            z: -3.4 - (i % 2) * 0.45,
            p: i * 1.7,
            t: 0,
          });
        }
      },
    },
    beach: {
      n: 'Beach',
      d: 'Waves to chase, sand to dig, a towel to nap on',
      hi: 'The beach! Listen to those waves.',
      sky: IS_NIGHT ? '#54599a' : '#9fd9f2',
      fog: 16,
      far: 44,
      b: {
        x0: -5.6,
        x1: 5.6,
        z0: -2.3,
        z1: 2.4,
      },
      obs: [
        [-4.3, -1.35, 0.15, 1, 0.5],
        [2.9, -1.3, 0, 0.9, 0.8],
        [5.7, -1.9, 0, 0.8, 0.8],
      ],
      crit: [],
      mk(g) {
        groundDisc(g, speckledTexture('#f2dcae', ['#e6cd9b', '#fae9c4', '#dcc18c', '#f7e3ba'], 1400, 10));
        const wet = new THREE.Mesh(
          new THREE.PlaneGeometry(60, 1.5),
          new THREE.MeshStandardMaterial({
            color: '#cfae7c',
            roughness: 0.3,
            envMapIntensity: 0.6,
          }),
        );
        wet.rotation.x = -Math.PI / 2;
        wet.position.set(0, 0.008, -3.1);
        g.add(wet);
        const sg = new THREE.PlaneGeometry(60, 26, 70, 30);
        const se = new THREE.Mesh(
          sg,
          new THREE.MeshStandardMaterial({
            color: '#3fa7c4',
            roughness: 0.16,
            envMapIntensity: 0.75,
            transparent: true,
            opacity: 0.9,
            flatShading: false,
          }),
        );
        se.rotation.x = -Math.PI / 2;
        se.position.set(0, 0.03, -16.3);
        g.add(se);
        this.sea = se;
        const fm = new THREE.Mesh(
          new THREE.PlaneGeometry(60, 0.34, 90, 1),
          new THREE.MeshBasicMaterial({
            color: '#ffffff',
            transparent: true,
            opacity: 0.85,
          }),
        );
        fm.rotation.x = -Math.PI / 2;
        fm.position.set(0, 0.045, -3.3);
        g.add(fm);
        this.foam = fm;
        const um = new THREE.Group();
        const cs = ['#e8604a', '#fff6e6'];
        for (let i = 0; i < 8; i++) {
          const m = new THREE.Mesh(
            new THREE.ConeGeometry(1.25, 0.5, 5, 1, true, i * 0.785, 0.785),
            matte(cs[i % 2], {
              side: 2,
            }),
          );
          m.position.y = 2;
          um.add(m);
        }
        um.add(cylinder(0.03, 0.03, 2.2, wood('#c98d58'), 0, 1.1, 0, 10));
        um.rotation.z = 0.12;
        placeAt(g, um, -4.6, 0, -1.75);
        const tw = group(roundedBox(1.35, 0.03, 1.9, 0.012, fabric('#5fa9d8'), 0, 0.02, 0));
        for (let i = 0; i < 4; i++) {
          tw.add(roundedBox(1.35, 0.032, 0.13, 0.01, fabric('#fff6e6'), 0, 0.022, -0.7 + i * 0.46));
        }
        placeAt(g, tw, -3.5, 0, -0.7, 0.18);
        const ca = new THREE.Group();
        const sd = fabric('#dcbc84');
        for (const [x, z, h] of [
          [-0.24, -0.2, 0.34],
          [0.24, -0.2, 0.34],
          [-0.24, 0.2, 0.26],
          [0.24, 0.2, 0.26],
          [0, 0, 0.48],
        ]) {
          ca.add(cylinder(0.1, 0.13, h, sd, x, h / 2, z, 14));
          const k = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 14), sd);
          k.position.set(x, h + 0.06, z);
          ca.add(k);
        }
        ca.add(roundedBox(0.6, 0.16, 0.5, 0.03, sd, 0, 0.08, 0));
        const fl = cylinder(0.006, 0.006, 0.2, wood('#a8683b'), 0, 0.7, 0, 6);
        const fg = extrude(
          (() => {
            const h = new THREE.Shape();
            h.moveTo(0, 0);
            h.lineTo(0.13, 0.04);
            h.lineTo(0, 0.09);
            h.closePath();
            return h;
          })(),
          0.004,
          matte('#e8604a'),
        );
        fg.position.set(0, 0.7, 0);
        ca.add(fl, fg);
        placeAt(g, ca, 2.9, 0, -1.3);
        this.castle = ca;
        for (const [x, z, s, r] of [
          [5.9, -2, 1.1, 0.5],
          [7.6, 0.2, 1.25, 2],
          [-7.2, -1.2, 1.2, 1],
        ]) {
          const t = new THREE.Group();
          let px = 0;
          for (let i = 0; i < 7; i++) {
            const c = cylinder(
              0.11 * s,
              0.13 * s,
              0.46 * s,
              wood('#a9805a'),
              px,
              0.22 * s + i * 0.42 * s,
              0,
              12,
            );
            c.rotation.z = -0.06 * i;
            px += 0.035 * i * s;
            t.add(c);
          }
          for (let i = 0; i < 8; i++) {
            const a = i * 0.785;
            const l = sphere(
              0.16 * s,
              fabric(i % 2 ? '#5fa65a' : '#74ba69'),
              0,
              0,
              0.75 * s,
              1,
              0.14,
              4.8,
              12,
            );
            const h = new THREE.Group();
            h.add(l);
            h.position.set(px + 0.05, 3.05 * s, 0);
            h.rotation.set(0.42, a, 0, 'YXZ');
            t.add(h);
          }
          for (let i = 0; i < 3; i++) {
            t.add(
              sphere(
                0.09 * s,
                wood('#8a5a34'),
                px + Math.cos(i * 2.1) * 0.14,
                2.92 * s,
                Math.sin(i * 2.1) * 0.14,
              ),
            );
          }
          placeAt(g, t, x, 0, z, r);
        }
        for (let i = 0; i < 16; i++) {
          const s =
            i % 3
              ? sphere(0.035, matte(pick(['#fbd9c8', '#fff6ee', '#f7b8a8'])), 0, 0, 0, 1.2, 0.5, 1, 8)
              : extrude(starShape(0.06), 0.015, matte('#f0956a'));
          if (!(i % 3)) {
            s.rotation.x = -HALF_PI;
          }
          s.position.set(randomBetween(6.5, -6.5), 0.02, randomBetween(-1.8, -2.7));
          g.add(s);
        }
        const bt = group(
          sphere(0.5, matte('#fffaf0'), 0, 0.1, 0, 2, 0.5, 0.8),
          cylinder(0.03, 0.03, 1.8, wood('#a8683b'), 0, 1.1, 0, 8),
        );
        const sl = new THREE.Shape();
        sl.moveTo(0, 0);
        sl.lineTo(0.95, 0.1);
        sl.lineTo(0, 1.5);
        sl.closePath();
        const sm = new THREE.Mesh(
          new THREE.ShapeGeometry(sl),
          matte('#e8604a', {
            side: 2,
          }),
        );
        sm.position.set(0.05, 0.45, 0);
        bt.add(sm);
        bt.position.set(6, 0.05, -17);
        bt.scale.setScalar(1.4);
        g.add(bt);
        this.boat = bt;
        const c = crabModel();
        placeAt(g, c, 1.2, 0, -2.1);
        this.crit.push({
          k: 'crab',
          o: c,
          x: 1.2,
          z: -2.1,
          p: 0,
          t: 0,
          v: 1,
        });
      },
    },
    woods: {
      n: 'Woodland trail',
      d: 'Smells to follow, logs to balance on, squirrels',
      hi: 'The woods! So many smells.',
      sky: IS_NIGHT ? '#3f4a6a' : '#c9dcc9',
      fog: 7,
      far: 21,
      b: {
        x0: -5.4,
        x1: 5.4,
        z0: -2.7,
        z1: 2.4,
      },
      obs: [
        [-3.4, -2.35, 0.1, 3, 0.6],
        [4.2, -2.6, 0, 0.9, 0.9],
        [1.6, -3, 0, 0.9, 0.7],
      ],
      crit: [],
      mk(g) {
        groundDisc(
          g,
          season.isWinter
            ? speckledTexture('#e8f0f9', ['#d5e2f0', '#f8fbff', '#dfe9f4', '#c9d6e6'], 1600, 11)
            : season.index === 2
              ? speckledTexture(
                  '#a98a5a',
                  ['#c98a3f', '#8f7a4a', '#d9a24a', '#7f8f4a', '#b5653a', '#99814f'],
                  2200,
                  11,
                )
              : speckledTexture(
                  '#8fa05c',
                  ['#7f944e', '#a3b36c', '#9a8a58', '#86a25a', season.index ? '#76924a' : '#d9b3c4'],
                  2000,
                  11,
                ),
        );
        const st = new THREE.Mesh(
          new THREE.PlaneGeometry(30, 1.3, 40, 2),
          new THREE.MeshStandardMaterial({
            color: '#6fb3b8',
            roughness: 0.12,
            envMapIntensity: 0.8,
          }),
        );
        const p = st.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 0.6) * 0.35);
        }
        st.rotation.x = -Math.PI / 2;
        st.position.set(0, 0.02, -4.5);
        g.add(st);
        for (let i = 0; i < 26; i++) {
          const x = -9 + i * 0.72;
          placeAt(
            g,
            sphere(
              randomBetween(0.26, 0.12),
              matte(pick(['#a9a296', '#8f897d', '#c2bbae'])),
              0,
              0,
              0,
              1.2,
              0.65,
              1,
              10,
            ),
            x,
            0.02,
            -4.5 - Math.sin(x * 0.6) * 0.35 + (i % 2 ? 0.72 : -0.72),
          );
        }
        const T =
          season.index === 2 ? ['#d98b3a', '#c9682f', '#e0ab45', '#9aa84f', '#b5532f'] : treePalette();
        for (const [x, z, s, k] of [
          [-6.4, -3.4, 1.5, 0],
          [4.2, -2.9, 1.35, 0],
          [-1.4, -6, 1.6, 0],
          [2.4, -7, 1.4, 1],
          [6.6, -5.6, 1.7, 0],
          [-4.4, -6.8, 1.5, 1],
          [-8.4, -6.5, 1.7, 0],
          [8.6, -3.2, 1.6, 0],
          [0.4, -8.8, 1.8, 0],
          [-6.6, -9.4, 1.7, 1],
          [4.6, -9.6, 1.8, 0],
          [7.4, -9, 1.6, 1],
          [-2.8, -10.5, 1.9, 0],
        ]) {
          placeAt(g, k ? pineTree(s * 0.95, '#5a7d5a') : leafTree(s, T), x, 0, z, x * 2);
        }
        const lg = group(
          cylinder(0.27, 0.29, 2.9, wood('#8a6242'), 0, 0.27, 0, 20),
          cylinder(0.2, 0.2, 2.92, matte('#5a3d28'), 0, 0.27, 0, 18),
        );
        lg.rotation.z = 0;
        for (const c of lg.children) {
          c.rotation.z = HALF_PI;
        }
        for (let i = 0; i < 4; i++) {
          lg.add(sphere(0.12, fabric('#7f9a4f'), -0.9 + i * 0.6, 0.5, 0.05 - (i % 2) * 0.1, 1.6, 0.3, 1, 10));
        }
        placeAt(g, lg, -3.4, 0, -2.35, 0.1);
        const sp = group(
          cylinder(0.36, 0.44, 0.42, wood('#8a6242'), 0, 0.21, 0, 22),
          cylinder(0.34, 0.34, 0.02, matte('#d9b98a'), 0, 0.425, 0, 22),
        );
        placeAt(g, sp, 1.6, 0, -3);
        for (let i = 0; i < 26; i++) {
          const x = randomBetween(8, -8);
          const z = randomBetween(-3, -7.5);
          if (Math.abs(z + 4.5) < 1 || season.isWinter) {
            continue;
          }
          if (i % 3) {
            const m = group(
              cylinder(0.025, 0.035, 0.13, matte('#fff1dc'), 0, 0.065, 0, 10),
              sphere(0.075, matte(i % 2 ? '#d9433a' : '#c98a4a'), 0, 0.14, 0, 1, 0.6, 1, 12),
            );
            placeAt(g, m, x, 0, z);
          } else {
            const f = new THREE.Group();
            for (let q = 0; q < 7; q++) {
              const l = sphere(0.05, fabric('#6f8f4a'), 0, 0.22, 0, 0.6, 4.5, 0.18, 8);
              const h = group(l);
              h.rotation.set(0.75, q * 0.9, 0, 'YXZ');
              f.add(h);
            }
            placeAt(g, f, x, 0, z);
          }
        }
        for (let i = 0; i < 2; i++) {
          const s = squirrelModel();
          placeAt(g, s, i ? 1.6 : -2.6, i ? 0.43 : 0.55, i ? -3 : -2.3);
          this.crit.push({
            k: 'sq',
            o: s,
            x: i ? 1.6 : -2.6,
            y: i ? 0.43 : 0.55,
            z: i ? -3 : -2.3,
            p: i * 2,
            t: 0,
          });
        }
      },
    },
  };
  /* the regulars: other people's dogs you can befriend */
  Object.assign(ACTIVITIES, moreActivities);
}
