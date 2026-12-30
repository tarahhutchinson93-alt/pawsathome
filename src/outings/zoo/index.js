/** The zoo: a long path with exhibits behind it, a train, a carousel and a passport to fill. */
import * as THREE from 'three';
import { ZOO, ZOO_X } from '../../config/zoo.js';
import { pick, randomBetween } from '../../core/helpers.js';
import { plantGrass } from '../../creatures/animal-behavior.js';
import { matte } from '../../engine/materials.js';
import { IS_NIGHT, grassPalette, placeAt, treePalette } from '../../engine/renderer.js';
import { sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { petsHere } from '../../house/travel.js';
import { SPOTS_BY_PLACE, startsActivity, startsSpotAction } from '../../input/tap-targets.js';
import { fence } from '../countryside.js';
import {
  OUTINGS,
  REGULARS,
  groundDisc,
  inviteGuests,
  leafTree,
  parkBench,
  speckledTexture,
  updateCritters,
} from '../destinations.js';
import { inviteRegulars } from '../invite-regulars.js';
import { groundPatch, pavingTexture } from '../scenery-kit.js';
import { elephantExhibit } from './exhibits/elephant.js';
import { giraffeExhibit } from './exhibits/giraffe.js';
import { SPRING, hotSpringExhibit } from './exhibits/hot-spring.js';
import { lionExhibit } from './exhibits/lion.js';
import { BURROWS, meerkatExhibit } from './exhibits/meerkat.js';
import { PENGUIN_GATE, penguinExhibit } from './exhibits/penguin.js';
import { redPandaExhibit } from './exhibits/red-panda.js';
import { balloonStand, exhibitSign, snackCart, zooGate } from './landmarks.js';
import { PASSPORT_BOARD, passportBoard } from './passport.js';
import { CAROUSEL, buildCarousel, buildTrain, updateCarousel, updateTrain } from './rides.js';
import { graphics } from '../../state/graphics.js';
import { session } from '../../state/session.js';
import { zoo } from '../../state/zoo.js';

export const ZOO_EXHIBITS = [
  giraffeExhibit,
  elephantExhibit,
  lionExhibit,
  meerkatExhibit,
  penguinExhibit,
  redPandaExhibit,
  hotSpringExhibit,
];

/** How close to the fence pets stand to look. */
const VIEWING_Z = -2.4;
const LAWN_BLADES = 5200;
const BACKDROP = { trees: 17, treeGap: 3, bushes: 40, bushGap: 1.33 };
/** How far grass keeps from things. */
const CLEARANCE = { path: 0.05, rails: 0.55, carousel: 0.4, exhibitShare: 0.55 };
const BENCHES = [ZOO_X.carousel - 2.1, ZOO_X.redPanda - 1.4];
/** The bank around the spring, as a multiple of its size. */
const SPRING_BANK = 1.25;
const ZOO_GUESTS = { few: 1, many: 3 };

function lowFence(fromX, toX, height = ZOO.fenceHeight) {
  const rail = fence(fromX, ZOO.fenceZ, toX, ZOO.fenceZ, '#caa57a');
  rail.scale.y = height;
  return rail;
}

function buildExhibits(g, critters) {
  zoo.exhibits = {};
  for (const exhibit of ZOO_EXHIBITS) {
    const { key, name, x, width, ground } = exhibit;
    if (ground) {
      g.add(groundPatch(matte(ground), x, -6.4, width * 1.18, 5.4));
      if (key === 'penguin') {
        g.add(
          lowFence(x - width / 2, PENGUIN_GATE.x - 0.45, exhibit.fenceHeight),
          lowFence(PENGUIN_GATE.x + 0.45, x + width / 2, exhibit.fenceHeight),
        );
      } else g.add(lowFence(x - width / 2, x + width / 2, exhibit.fenceHeight));
      placeAt(g, exhibitSign(name), x + width / 2 - 0.65, 0, -2.98, -0.1);
    }
    const add = (kind, model, atX, atZ, turn, extra) => {
      placeAt(g, model, atX, 0, atZ, turn);
      const critter = {
        k: kind,
        o: model,
        x: atX,
        z: atZ,
        p: randomBetween(6),
        t: randomBetween(3),
        ...extra,
      };
      critters.push(critter);
      return critter;
    };
    zoo.exhibits[key] = exhibit.build({ g, add });
  }
}

function buildPath(g) {
  const { z, width } = ZOO.path;
  const paving = new THREE.Mesh(
    new THREE.PlaneGeometry(ZOO.halfWidth * 2 + 6, width),
    matte('#fff', { map: pavingTexture(['#e6d3b6', '#dcc5a4', '#eedfc6', '#d8bf9c'], 34, 2) }),
  );
  paving.rotation.x = -Math.PI / 2;
  paving.position.set(0, 0.012, z);
  paving.renderOrder = 1;
  paving.receiveShadow = true;
  g.add(paving);
}

function plantBackdrop(g) {
  const leaves = treePalette();
  for (let i = 0; i < BACKDROP.trees; i++) {
    const x = -24 + i * BACKDROP.treeGap;
    placeAt(g, leafTree(1.35 + (i % 3) * 0.18, leaves), x, 0, -11.4 - (i % 2) * 1.6, i);
  }
  for (let i = 0; i < BACKDROP.bushes; i++)
    placeAt(
      g,
      sphere(randomBetween(0.62, 0.45), fabric(pick(leaves)), 0, 0.3, 0, 1.3, 0.9, 1, 12),
      -26 + i * BACKDROP.bushGap,
      0,
      -10.2 + Math.sin(i * 1.3) * 0.35,
    );
  for (let i = 0; i < ZOO_EXHIBITS.length - 1; i++) {
    const gap =
      (ZOO_EXHIBITS[i].x +
        ZOO_EXHIBITS[i].width / 2 +
        ZOO_EXHIBITS[i + 1].x -
        ZOO_EXHIBITS[i + 1].width / 2) /
      2;
    if (Math.abs(gap - ZOO_X.carousel) > 2)
      for (const z of [-5, -6.4, -7.8])
        placeAt(g, sphere(0.42, fabric(pick(leaves)), 0, 0.28, 0, 0.9, 1, 1.5, 12), gap, 0, z);
  }
}

function buildZoo(g) {
  const palette = grassPalette();
  const lawn = groundDisc(g, speckledTexture(palette[0], palette.slice(1), 900, 18));
  lawn.scale.setScalar(1.3);
  buildPath(g);
  buildExhibits(g, this.crit);
  this.train = buildTrain(g);
  this.carousel = buildCarousel(g);
  placeAt(g, zooGate(), ZOO_X.gate - 1.2, 0, -1.9, 0.5);
  this.passport = placeAt(g, passportBoard(), PASSPORT_BOARD.x, 0, PASSPORT_BOARD.z, 0.08);
  placeAt(g, snackCart(), SNACK_CART.x, 0, SNACK_CART.z, -0.1);
  placeAt(g, balloonStand(), ZOO_X.carousel + 2.2, 0, -2.95);
  placeAt(g, parkBench(), BENCHES[0], 0, -2.95, 0.1);
  placeAt(g, parkBench(), BENCHES[1], 0, -2.95, -0.1);
  plantBackdrop(g);
  plantGrass(g, g, LAWN_BLADES);
}

/** Keeps the grass off the path, the rails and the exhibits. */
function isBareGround(x, z) {
  if (
    Math.abs(z - ZOO.path.z) < ZOO.path.width / 2 + CLEARANCE.path ||
    Math.abs(z - ZOO.railZ) < CLEARANCE.rails
  )
    return true;
  if (Math.hypot(x - CAROUSEL.x, z - CAROUSEL.z) < CAROUSEL.radius + CLEARANCE.carousel) return true;
  if (Math.hypot((x - SPRING.x) / SPRING.radiusX, (z - SPRING.z) / SPRING.radiusZ) < SPRING_BANK) return true;
  return (
    z < ZOO.fenceZ &&
    ZOO_EXHIBITS.some((exhibit) => Math.abs(x - exhibit.x) < exhibit.width * CLEARANCE.exhibitShare)
  );
}

export const SNACK_CART = { x: ZOO_X.lion - 1.7, z: -2.8 };

const zooPlace = {
  n: 'Zoo',
  d: 'Elephants, penguins, a lion, a little train and a passport to fill with stamps',
  hi: 'The zoo! Meet all eight kinds of animal to fill your passport.',
  sky: IS_NIGHT ? '#54599a' : '#a9d8f0',
  fog: 15,
  far: 42,
  b: { x0: -ZOO.halfWidth + 0.6, x1: ZOO.halfWidth - 0.4, z0: ZOO.backZ, z1: ZOO.frontZ },
  grassReach: ZOO.halfWidth + 1,
  isBare: isBareGround,
  obs: [
    ...ZOO_EXHIBITS.flatMap((exhibit) => exhibit.obstacles),
    [PASSPORT_BOARD.x, PASSPORT_BOARD.z, 0, 1.5, 0.4],
    [SNACK_CART.x, SNACK_CART.z, 0, 1.3, 0.8],
    [ZOO_X.carousel + 2.2, -2.95, 0, 0.7, 0.6],
    [BENCHES[0], -2.95, 0, 1.8, 0.6],
    [BENCHES[1], -2.95, 0, 1.8, 0.6],
    [ZOO_X.gate - 2.35, -1.3, 0, 0.5, 0.5],
    [ZOO_X.gate - 0.05, -2.5, 0, 0.5, 0.5],
  ],
  crit: [],
  mk: buildZoo,
};

function updateZoo(dt) {
  const place = OUTINGS.zoo;
  if (session.place !== 'yard' || session.outingKey !== 'zoo' || !place.g) return;
  for (const exhibit of ZOO_EXHIBITS) exhibit.update(zoo.exhibits[exhibit.key], dt);
  updateTrain(place.train, dt);
  updateCarousel(place.carousel, dt);
}

const at = (critter, height, radius) => {
  const { x, z } = critter.o.position;
  return [x, height, z, radius];
};

const sniff = (label) => [label, 2, startsSpotAction('sniffO')];
const watch = (label) => [label, 2, startsSpotAction('watchO')];

function zooSpots() {
  const { giraffe, elephant, lion, penguin, redPanda, capybara } = zoo.exhibits;
  if (!giraffe) return [];
  return [
    {
      n: 'Zoo passport',
      h: [[PASSPORT_BOARD.x, 1, PASSPORT_BOARD.z, 0.6]],
      x: PASSPORT_BOARD.x,
      z: VIEWING_Z,
      a: [['See your stamps', 2, startsActivity('zstamps')], sniff('Sniff it')],
    },
    {
      n: 'Zoo train',
      h: OUTINGS.zoo.train.cars.map((car) => [car.position.x, 0.5, ZOO.railZ, 0.5]),
      x: OUTINGS.zoo.train.x,
      z: VIEWING_Z,
      a: [['All aboard!', 2, startsActivity('ztrain')], sniff('Sniff the wheels')],
    },
    {
      n: 'Giraffes',
      h: [at(giraffe.adult, 2, 0.8), at(giraffe.adult, 3.2, 0.7), at(giraffe.baby, 1.4, 0.7)],
      x: ZOO_X.giraffe,
      z: VIEWING_Z,
      a: [['Feed a giraffe', 2, startsActivity('zgiraffe')], watch('Look up, and up')],
    },
    {
      n: 'Elephants',
      h: [at(elephant.mother, 1.2, 0.95), at(elephant.calf, 0.6, 0.5)],
      x: ZOO_X.elephant,
      z: VIEWING_Z,
      a: [['Elephant shower', 2, startsActivity('zelephant')], watch('Watch the calf')],
    },
    {
      n: 'Snack cart',
      h: [[SNACK_CART.x, 1, SNACK_CART.z, 0.7]],
      x: SNACK_CART.x,
      z: VIEWING_Z + 0.3,
      a: [['Beg for a snack', 2, startsActivity('zsnack')], sniff('Sniff for crumbs')],
    },
    {
      n: 'Lion',
      h: [at(lion.lion, 1.1, 0.9)],
      x: ZOO_X.lion,
      z: VIEWING_Z,
      a: [['Roaring lesson', 2, startsActivity('zlion')], watch('Stare back')],
    },
    {
      n: 'Carousel',
      h: [[CAROUSEL.x, 1.2, CAROUSEL.z, 1.4]],
      x: CAROUSEL.x,
      z: VIEWING_Z,
      a: [['Ride it', 2, startsActivity('zcarousel')], watch('Watch it turn')],
    },
    {
      n: 'Meerkats',
      h: BURROWS.map(([x, z]) => [x, 0.35, z, 0.42]),
      x: ZOO_X.meerkat,
      z: VIEWING_Z,
      a: [['Lookout game', 2, startsActivity('zmeerkat')], watch('Keep watch too')],
    },
    {
      n: 'Penguins',
      h: penguin.colony.map((bird) => at(bird, 0.4, 0.42)),
      x: ZOO_X.penguin,
      z: VIEWING_Z,
      a: [['Lead the penguin parade', 2, startsActivity('zpenguin')], watch('Watch them waddle')],
    },
    {
      n: 'Red pandas',
      h: [at(redPanda.model, 0.7, 0.5), at(redPanda.napper, 1.1, 0.5)],
      x: ZOO_X.redPanda,
      z: VIEWING_Z,
      a: [['Copy the red panda', 2, startsActivity('zpanda')], watch('Admire that tail')],
    },
    {
      n: 'Flamingos',
      h: capybara.flock.map((bird) => at(bird, 0.8, 0.45)),
      x: ZOO_X.flamingo - 0.8,
      z: VIEWING_Z,
      a: [['One-leg contest', 2, startsActivity('zflamingo')], watch('Watch them')],
    },
    {
      n: 'Hot spring',
      h: [[SPRING.x, 0.1, SPRING.z, 0.9], ...capybara.soakers.map((soaker) => at(soaker, 0.4, 0.45))],
      x: SPRING.x,
      z: VIEWING_Z,
      a: [
        ['Soak with the capybaras', 2, startsActivity('zcapybara')],
        ['Dip a paw', 2, startsSpotAction('dip')],
      ],
    },
  ];
}

export function setup() {
  OUTINGS.zoo = zooPlace;
  updateCritters.extend(
    (base) =>
      function (dt) {
        base(dt);
        updateZoo(dt);
      },
  );
  inviteGuests.extend(
    (base) =>
      function () {
        base();
        if (session.place !== 'yard' || session.outingKey !== 'zoo') return;
        const count = petsHere().length > 3 || graphics.qualityReduction ? ZOO_GUESTS.few : ZOO_GUESTS.many;
        inviteRegulars(REGULARS.slice(0, 6), count, {
          wear: { neck: { id: 'bandana', c: 0 } },
          area: { x0: -16, x1: 12, z0: -1.5, z1: 1.8 },
        });
      },
  );
  SPOTS_BY_PLACE.zoo = zooSpots;
}
