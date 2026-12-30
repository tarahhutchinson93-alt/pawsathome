/**
 * A bigger beach, and more to do everywhere
 */
import * as THREE from 'three';
import { buryFriend } from '../activities/beach/bury-friend.js';
import { chargeIntoSea } from '../activities/beach/charge-into-sea.js';
import { chaseGulls } from '../activities/beach/chase-gulls.js';
import { diveOffDock } from '../activities/beach/dive-off-dock.js';
import { exploreTidePool } from '../activities/beach/explore-tide-pool.js';
import { goSurfing } from '../activities/beach/go-surfing.js';
import { huntTreasure } from '../activities/beach/hunt-treasure.js';
import { playBeachBall } from '../activities/beach/play-beach-ball.js';
import { ACTIVITIES, cleanUpActivity } from '../activities/home/base-activities.js';
import { copyTheLeader } from '../activities/together/copy-the-leader.js';
import { guardPicnic } from '../activities/together/guard-picnic.js';
import { hideInScenery } from '../activities/together/hide-in-scenery.js';
import { sound } from '../audio/sound-effects.js';
import { extendMethod } from '../core/extensible.js';
import { chancePerFrame, clamp, ease, lerp, pick, randomBetween } from '../core/helpers.js';
import { HALF_PI, TAU, chance, seconds } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { camera3d, canvasTexture, placeAt, scene } from '../engine/renderer.js';
import { cylinder, extrude, group, roundedBox, sphere, starShape } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { pets } from '../game/session.js';
import { petsHere } from '../house/travel.js';
import { SPOTS_BY_PLACE, startsActivity, startsSpotAction } from '../input/tap-targets.js';
import { rockModel } from './countryside.js';
import { OUTINGS, REGULARS, guests, inviteGuests, updateCritters } from './destinations.js';
import { angleTo } from '../pets/behavior/furniture-use.js';
import { freeSpot } from '../pets/movement/personal-space.js';
import { ensureNature } from '../pets/personality/nature.js';
import { Pet } from '../pets/pet.js';
import { savedGame } from '../save/game-save.js';
import { playScript } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { graphics } from '../state/graphics.js';
import { session } from '../state/session.js';
import { drawTray } from '../ui/toolbar.js';
import { glossy } from '../wardrobe/party-items.js';

export const gatherFamily = (p, n) =>
  petsHere()
    .filter((other) => other !== p && other.root.visible && other.activity !== 'bath')
    .sort((petA, petB) => (petA.isVisitor ? 1 : 0) - (petB.isVisitor ? 1 : 0))
    .slice(0, n)
    .map((q) => {
      const s = playScript(
        [q],
        (function* () {
          for (;;) {
            yield seconds(0.5);
          }
        })(),
      );
      s.key = 'crew';
      return {
        q,
        s,
      };
    });

export const showGameButtons = (L) => {
  session.gameButtons = L;
  drawTray();
};

export const hideGameButtons = () => {
  session.gameButtons = null;
  drawTray();
};

export const angleTowardCamera = (q) => clamp(angleTo(q, camera3d.position), -1.1, 1.1);
export const TIDE_POOL_CREATURES = [
  'Starfish',
  'Hermit crab',
  'Sea snail',
  'Tiny shrimp',
  'Sea urchin',
  'Blenny',
  'Anemone',
  'Seahorse',
  'Baby octopus',
  'Moon jelly',
];

/** Runs once at start-up, in the order listed in app/features.js. */
function extendMk(base) {
  return function (g) {
    base.call(this, g);
    const wd = wood('#b98d5e');
    const dk = wood('#8a6242');
    const rk = () => rockModel(pick(['#a9a094', '#948b80', '#b9b0a2']));
    for (const o of g.children) {
      if (o.type === 'Group' && Math.abs(o.position.x - 7.6) < 0.01 && Math.abs(o.position.z - 0.2) < 0.01) {
        o.position.set(12.4, 0, -1.2);
      }
      if (o.type === 'Group' && Math.abs(o.position.x + 7.2) < 0.01) {
        o.position.set(-12.2, 0, -1.8);
      }
    }
    /* dock */
    const D = new THREE.Group();
    for (let i = 0; i < 17; i++) {
      D.add(roundedBox(1.2, 0.05, 0.25, 0.015, wd, 0, 0.32, -i * 0.28));
    }
    for (const s of [-1, 1]) {
      D.add(roundedBox(0.07, 0.09, 4.8, 0.02, dk, s * 0.5, 0.25, -2.2));
      for (const z of [-0.1, -2.2, -4.3]) {
        D.add(
          cylinder(0.06, 0.07, 1.1, dk, s * 0.62, 0.15, z, 10),
          sphere(0.075, matte('#fff6e6'), s * 0.62, 0.72, z, 1, 0.7, 1, 10),
        );
      }
    }
    D.add(roundedBox(1.2, 0.04, 0.55, 0.015, wd, 0, 0.17, 0.34));
    D.children[D.children.length - 1].rotation.x = 0.5;
    placeAt(g, D, -7.6, 0, -2.2);
    /* tide pools */
    const P = new THREE.Group();
    const wt = new THREE.MeshStandardMaterial({
      color: '#4fb0bf',
      roughness: 0.08,
      envMapIntensity: 0.9,
      transparent: true,
      opacity: 0.86,
    });
    for (const [x, z, r] of [
      [-0.45, 0.05, 0.58],
      [0.6, -0.1, 0.42],
    ]) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(r, 30), wt);
      c.rotation.x = -Math.PI / 2;
      c.position.set(x, 0.13, z);
      P.add(c);
      const b = new THREE.Mesh(new THREE.CircleGeometry(r, 30), matte('#d9c18e'));
      b.rotation.x = -Math.PI / 2;
      b.position.set(x, 0.03, z);
      P.add(b);
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * TAU;
        P.add(
          sphere(
            randomBetween(0.17, 0.11),
            rk(),
            x + Math.cos(a) * (r + 0.05),
            0.06,
            z + Math.sin(a) * (r + 0.02),
            1.25,
            0.95,
            1,
            9,
          ),
        );
      }
    }
    for (let i = 0; i < 4; i++) {
      const s = extrude(starShape(0.05), 0.014, matte(pick(['#e8745a', '#f0b04a', '#b06ac0'])));
      s.rotation.x = -HALF_PI;
      s.position.set(-0.45 + randomBetween(0.35, -0.35), 0.05, 0.05 + randomBetween(0.3, -0.3));
      P.add(s);
    }
    for (let i = 0; i < 6; i++) {
      P.add(
        sphere(
          0.03,
          fabric('#5f9f6a'),
          0.6 + randomBetween(0.25, -0.25),
          0.07,
          -0.1 + randomBetween(0.2, -0.2),
          0.5,
          2.6,
          0.5,
          7,
        ),
      );
    }
    placeAt(g, P, 8.3, 0, -1.8);
    this.tailPhase = P;
    /* surfboards stuck in the sand, driftwood, gulls */
    const bd = (c, s) => {
      const b = new THREE.Group();
      const m = sphere(0.5, glossy(c, 0.35), 0, 0, 0, 0.46, 2.05, 0.085, 26);
      b.add(m, sphere(0.5, glossy(s, 0.35), 0, 0, 0.004, 0.1, 1.95, 0.088, 16));
      return b;
    };
    for (const [x, c, s, r] of [
      [3.65, '#f3c14b', '#e8604a', 0.1],
      [4.25, '#58b0c4', '#fff6e6', -0.09],
    ]) {
      const b = bd(c, s);
      b.rotation.set(-0.12, 0, r);
      placeAt(g, group(b), x, 0.82, -2.4);
    }
    const sb = (this.slowBlinkTimer = bd('#f58f6c', '#fff6e6'));
    sb.rotation.x = Math.PI / 2;
    const sg = (this.sg = group(sb));
    sg.visible = false;
    g.add(sg);
    const lg = cylinder(0.11, 0.14, 1.7, wood('#cdb896'), 0, 0, 0, 12);
    lg.rotation.z = HALF_PI;
    placeAt(g, group(lg), -1.6, 0.09, -2.75, 0.15);
    for (let i = 0; i < 16; i++) {
      const s = sphere(0.032, matte(pick(['#fbd9c8', '#fff6ee', '#f7b8a8'])), 0, 0, 0, 1.2, 0.5, 1, 8);
      s.position.set((i % 2 ? 1 : -1) * randomBetween(10, 6.5), 0.02, randomBetween(2, -2.4));
      g.add(s);
    }
    this.gl = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Group();
      const w = matte('#ffffff');
      const gy = matte('#aeb9c4');
      const W = [];
      m.add(
        sphere(0.075, w, 0, 0.13, 0, 0.85, 0.8, 1.5, 12),
        sphere(0.047, w, 0, 0.21, 0.085, 1, 1, 1, 10),
        cylinder(0.004, 0.016, 0.055, matte('#f0a23a'), 0, 0.205, 0.145, 6),
        sphere(0.008, matte('#222'), 0.032, 0.22, 0.115),
        sphere(0.008, matte('#222'), -0.032, 0.22, 0.115),
        sphere(0.05, gy, 0, 0.145, -0.05, 1.05, 0.6, 1.5, 10),
      );
      m.children[2].rotation.x = HALF_PI;
      for (const s of [-1, 1]) {
        m.add(cylinder(0.005, 0.005, 0.09, matte('#f0a23a'), s * 0.025, 0.045, 0, 5));
        const h = new THREE.Group();
        const f = sphere(0.11, gy, s * 0.1, 0, 0, 1.15, 0.1, 0.5, 10);
        h.add(f);
        h.position.set(s * 0.04, 0.15, 0);
        h.visible = false;
        m.add(h);
        W.push(h);
      }
      const x = randomBetween(1.4, -3.4);
      const z = randomBetween(-1.2, -2.4);
      m.position.set(x, 0, z);
      m.rotation.y = randomBetween(6);
      m.traverse((o) => {
        o.castShadow = true;
      });
      g.add(m);
      this.gl.push({
        o: m,
        W,
        x,
        z,
        t: randomBetween(3),
        up: 0,
        a: randomBetween(6),
      });
    }
    const bb = (this.bb = sphere(
      0.2,
      matte('#fff', {
        map: canvasTexture(256, 128, (x) => {
          ['#e8604a', '#fff6e6', '#58b0c4', '#fff6e6', '#f3c14b', '#fff6e6'].forEach((k, i) => {
            x.fillStyle = k;
            x.fillRect(i * 42.7, 0, 43, 128);
          });
        }),
      }),
      0,
      0,
      0,
      1,
      1,
      1,
      22,
    ));
    bb.castShadow = true;
    bb.position.set(1.7, 0.2, 1.95);
    g.add(bb);
    const hp = (this.hp = sphere(0.5, fabric('#ecd3a2'), 0, 0, 0, 1, 0.5, 1.15, 20));
    hp.visible = false;
    g.add(hp);
  };
}

function extendUpdateCritters(base) {
  return function (dt) {
    base(dt);
    if (session.place !== 'yard' || session.outingKey !== 'beach' || !OUTINGS.beach.gl) {
      return;
    }
    for (const b of OUTINGS.beach.gl) {
      if (b.up <= 0) {
        for (const p of petsHere()) {
          if (Math.hypot(p.pos.x - b.o.position.x, p.pos.z - b.o.position.z) < (p.v > 1.2 ? 1.5 : 0.6)) {
            b.up = randomBetween(8, 5.5);
            b.a = randomBetween(6);
            if (chancePerFrame(0.5)) {
              sound.tone(
                randomBetween(1250, 1000),
                randomBetween(900, 750),
                0.16,
                'sawtooth',
                0.03,
                0,
                [1500, 1900, 1200],
              );
            }
            break;
          }
        }
      }
      if (b.up > 0) {
        b.up -= dt;
        const h = 1.7 * clamp(b.up / 1.6, 0, 1);
        b.a += dt * 1.1;
        const r = 2.2;
        const x = -0.6 + Math.cos(b.a) * r * 1.5;
        const z = -3 + Math.sin(b.a) * r;
        const o = b.o.position;
        if (b.up < 1.6) {
          b.x = clamp(b.x, -3.4, 1.6);
        }
        const tx = b.up < 1.6 ? b.x : x;
        const tz = b.up < 1.6 ? b.z : z;
        const dx = tx - o.x;
        const dz = tz - o.z;
        o.x += dx * ease(2.2, dt);
        o.z += dz * ease(2.2, dt);
        o.y = lerp(o.y, b.up < 0.05 ? 0 : h, ease(3, dt));
        if (Math.hypot(dx, dz) > 0.05) {
          b.o.rotation.y = Math.atan2(dx, dz);
        }
        const f = Math.sin(clock.now * 17 + b.a * 3) * 0.7;
        b.W[0].visible = b.W[1].visible = o.y > 0.04;
        b.W[0].rotation.z = -f;
        b.W[1].rotation.z = f;
        if (b.up <= 0) {
          o.y = 0;
          b.W[0].visible = b.W[1].visible = false;
          b.t = 1;
        }
      } else {
        b.t -= dt;
        b.o.position.y = lerp(b.o.position.y, 0, ease(8, dt));
        if (b.t < 0) {
          b.t = randomBetween(3.5, 1);
          b.go = chance(0.6);
          if (b.go) {
            b.tx = clamp(b.o.position.x + randomBetween(0.8, -0.8), -3.6, 1.6);
            b.tz = clamp(b.o.position.z + randomBetween(0.5, -0.5), -2.6, -1);
          }
        }
        if (b.go) {
          const o = b.o.position;
          const dx = b.tx - o.x;
          const dz = b.tz - o.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.04) {
            b.go = 0;
          } else {
            b.o.rotation.y = Math.atan2(dx, dz);
            o.x += (dx / d) * dt * 0.3;
            o.z += (dz / d) * dt * 0.3;
            o.y = Math.abs(Math.sin(clock.now * 13)) * 0.012;
          }
        }
        b.o.children[1].position.y = 0.21 + (b.go ? Math.sin(clock.now * 13) * 0.008 : 0);
      }
    }
  };
}

function extendInviteGuests(base) {
  return function () {
    base();
    if (session.outingKey !== 'beach' || session.place !== 'yard' || !guests.length) {
      return;
    }
    const want = clamp(
      6 - petsHere().filter((pet) => !pet.isVisitor).length,
      1,
      graphics.qualityReduction ? 2 : 3,
    );
    const day = Math.floor(Date.now() / 864e5);
    while (guests.length < want) {
      const r = [...Array(6)]
        .map((_, i) => REGULARS[(day + i) % 6])
        .find((r) => !guests.some((g) => g.data.id === r.id));
      if (!r) {
        break;
      }
      const d = JSON.parse(JSON.stringify(r));
      Object.assign(d, {
        food: 90,
        water: 90,
        clean: 85,
        joy: 75,
        energy: 95,
        wear: {
          neck: {
            id: 'bandana',
            c: 1,
          },
        },
        tr: {},
        loc: session.outingKey,
      });
      ensureNature(d);
      const pet = new Pet(d);
      pet.isVisitor = true;
      pet.loc = session.outingKey;
      pet.lab = '';
      scene.add(pet.root);
      const q = freeSpot(pet, [2, -3, 5][guests.length] || 0, 0.4);
      pet.pos.set(q[0], 0, q[1]);
      pet.yaw = pet.wantYaw = randomBetween(3, -3);
      pet.ground();
      pets.push(pet);
      guests.push(pet);
    }
    drawTray();
  };
}

export function setup() {
  Object.assign(OUTINGS.beach, {
    d: 'Waves, a dock, tide pools, surfboards and gulls to chase',
    b: {
      x0: -10,
      x1: 10,
      z0: -2.3,
      z1: 2.5,
    },
  });
  OUTINGS.beach.obs.push([-7.6, -2.25, 0, 1.35, 0.55], [8.3, -1.8, 0, 2.3, 1], [3.95, -2.35, 0, 0.9, 0.25]);
  extendMethod(OUTINGS.beach, 'mk', extendMk);
  /* gulls potter about, and go up in a cloud when somebody comes running */
  updateCritters.extend(extendUpdateCritters);
  Object.assign(ACTIVITIES, {
    gullz: chaseGulls,
    /* keep the ball up */ bball: playBeachBall,
    /* dock diving */ dockd: diveOffDock,
    /* surfing */ surf: goSurfing,
    /* tide pool: catch, look, let go */ tide: exploreTidePool,
    /* bury a friend */ bury: buryFriend,
    /* everybody in */ allin: chargeIntoSea,
    /* buried treasure: warmer, colder */ treas: huntTreasure,
    /* anywhere at all: copy me */ leader: copyTheLeader,
    /* a picnic, guarded */ picnic: guardPicnic,
    /* hide and seek with a friend, among the trees */ seek3: hideInScenery,
  });
  {
    const cl = [
      'gullz',
      'bball',
      'dockd',
      'surf',
      'tide',
      'bury',
      'allin',
      'treas',
      'leader',
      'picnic',
      'seek3',
    ];
    cleanUpActivity.extend(
      (base) =>
        function (k) {
          base(k);
          if (cl.includes(k) && session.gameButtons) {
            session.gameButtons = null;
            drawTray();
          }
        },
    );
  }
  for (const [k, v] of Object.entries({
    ag: 0,
    ln: 0,
    kh: 0,
    bb: 0,
    dk: 0,
    sf: 0,
    td: [],
    tr2: 0,
    ld: 0,
    pn: 0,
  })) {
    if (savedGame[k] === undefined) {
      savedGame[k] = v;
    }
  }
  SPOTS_BY_PLACE.beach = ((f0) => () => [
    ...f0(),
    {
      n: 'Dock',
      h: [
        [-7.6, 0.3, -2.6, 0.6],
        [-7.6, 0.3, -3.8, 0.6],
        [-7.6, 0.3, -5, 0.6],
      ],
      x: -7.6,
      z: -2,
      a: [
        ['Dive off it', 0, startsActivity('dockd')],
        ['Fish from it', 1, startsActivity('dockd')],
        ['Sniff the posts', 2, startsSpotAction('sniffO')],
      ],
      auto: ['sniffO', 'lookup', 'shade'],
    },
    {
      n: 'Tide pool',
      h: [
        [7.8, 0.1, -1.8, 0.65],
        [8.9, 0.1, -1.9, 0.5],
      ],
      x: 8,
      z: -1.6,
      a: [
        ['Catch and release', 2, startsActivity('tide')],
        ['Dip a paw', 2, startsSpotAction('dip')],
        ['Watch quietly', 2, startsSpotAction('watchO')],
      ],
      auto: ['dip', 'watchO', 'watchO'],
    },
    {
      n: 'Surfboards',
      h: [
        [3.65, 0.8, -2.4, 0.4],
        [4.25, 0.8, -2.4, 0.4],
      ],
      x: 3.95,
      z: -2.2,
      a: [
        ['Go surfing', 2, startsActivity('surf')],
        ['Boop a board', 2, startsSpotAction('boop')],
      ],
      auto: ['sniffO', 'boop'],
    },
    {
      n: 'Beach ball',
      h: [[1.7, 0.2, 1.95, 0.3]],
      x: 1.7,
      z: 1.8,
      a: [
        ['Keep it up', 2, startsActivity('bball')],
        ['Boop it', 2, startsSpotAction('boop')],
      ],
      auto: ['boop', 'boop'],
    },
  ])(SPOTS_BY_PLACE.beach);
  /* more friends at the beach */
  inviteGuests.extend(extendInviteGuests);
}
