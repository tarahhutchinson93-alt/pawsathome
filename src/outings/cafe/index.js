/** The Corner café: a sunny terrace where pets eat, drink and make friends. */
import * as THREE from 'three';
import { BARISTA, CAFE, CAFE_REGULARS } from '../../config/cafe.js';
import { ease, lerp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { swing } from '../../engine/idle-motion.js';
import { mergeScenery } from '../../engine/merge-scenery.js';
import { emitParticles } from '../../engine/particles.js';
import { IS_NIGHT, placeAt, treePalette } from '../../engine/renderer.js';
import { sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { petsHere } from '../../house/travel.js';
import { SPOTS_BY_PLACE, startsActivity, startsSpotAction } from '../../input/tap-targets.js';
import {
  BARISTA_SPOT,
  BOOKCASE,
  FIREPLACE,
  STORY_CORNER,
  bookcase,
  bunting,
  candleLantern,
  fireplace,
  ivy,
  logBasket,
  roundRug,
  woodenDeck,
} from './cozy-models.js';
import {
  BALL_PIT,
  CAT_SHELVES,
  COUNTER,
  CUSHION_NEST,
  FRIEND_WALL,
  JUKEBOX,
  LIGHT_POSTS,
  SEAT_OFFSET,
  TABLES,
  ballPit,
  cafeBuilding,
  catShelves,
  cobbles,
  cushionNest,
  flowerBox,
  friendWall,
  jukebox,
  lampPost,
  lightString,
  menuBoard,
  serviceCounter,
  terraceTable,
  townHouses,
} from './furnishings.js';
import { OUTINGS, groundDisc, inviteGuests, leafTree, updateCritters } from '../destinations.js';
import { inviteRegulars } from '../invite-regulars.js';
import { Pet } from '../../pets/pet.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose } from '../../scripting/script-runner.js';
import { cafe } from '../../state/cafe.js';
import { clock } from '../../state/clock.js';
import { graphics } from '../../state/graphics.js';
import { session } from '../../state/session.js';

const FLOWER_BOXES = [
  [-9.4, 0.6],
  [9.4, 0.6],
];
const TREES = [
  [-11.4, -4],
  [11.4, -4.2],
  [-13.6, -1.6],
  [13.8, -1.4],
];
const BUSHES = 7;
const BARISTA_NEEDS = { food: 90, water: 90, clean: 95, joy: 95, energy: 95 };
/** Toffee turns to anybody this close to the counter. */
const NOTICES_WITHIN = 3.5;
/** x, y, z, size */
const LANTERNS = [
  [-2.55, 0, -3.3, 1],
  [2.6, 0, -3.35, 1.1],
  [-7.6, 0, 0.1, 0.9],
  [-3.7, 0, 0.2, 0.75],
  [4.9, 0, -3.75, 1.2],
  [8.3, 0, -1.6, 0.9],
];
/** x, top, width, height */
const IVY = [
  [-7.6, 3.4, 1.1, 1.9],
  [-2.95, 3.4, 0.7, 1.2],
  [2.85, 3.4, 0.6, 1.5],
  [4.75, 3.4, 0.5, 1],
  [7.9, 3.4, 0.9, 2.2],
];

/** Your own pets come first; the more of them there are, the fewer guests. */
const SEATS_FOR_EVERYBODY = 7;
const GUESTS = { fewest: 2, most: 4, mostWhenSlow: 3 };
const RECORD_SPEED = 3.2;

/** How many café regulars any of your pets has got to know. */
export const cafeFriends = () =>
  CAFE_REGULARS.filter(({ id }) =>
    Object.entries(savedGame.bond).some(([key, points]) => points >= 1 && key.split('+').includes(id)),
  );

/** The parts that never move: they are joined together, so there is little to draw. */
function buildStillParts(still) {
  townHouses(still);
  placeAt(still, cafeBuilding(), 0, 0, CAFE.wallZ);
  placeAt(still, serviceCounter(), COUNTER.x, 0, COUNTER.z);
  TABLES.forEach(({ x, z }, i) => placeAt(still, terraceTable(i ? '#8ec9cf' : '#f3b0a0'), x, 0, z));
  placeAt(still, cushionNest(), CUSHION_NEST.x, 0, CUSHION_NEST.z);
  placeAt(still, catShelves(), 0, 0, 0);
  placeAt(still, menuBoard(), -2.95, 0, -2.95, 0.3);
  placeAt(still, bookcase(), BOOKCASE.x, 0, BOOKCASE.z);
  placeAt(still, logBasket(), FIREPLACE.x + 1.5, 0, -3.75);
  placeAt(
    still,
    roundRug(1.75, ['#c8604f', '#f0d9b0', '#c8604f', '#f7ead0']),
    STORY_CORNER.x,
    0,
    STORY_CORNER.z,
  );
  placeAt(
    still,
    roundRug(2.1, ['#5f8a86', '#f0d9b0', '#7fa9a2', '#f7ead0']),
    CUSHION_NEST.x,
    0,
    CUSHION_NEST.z,
  );
  for (const [x, z] of FLOWER_BOXES) placeAt(still, flowerBox(), x, 0, z, Math.PI / 2);
  for (const [x, y, z, size] of LANTERNS) placeAt(still, candleLantern(size), x, y, z, x);
  for (const [x, y, width, height] of IVY) placeAt(still, ivy(width, height, x), x, y, CAFE.wallZ + 0.02);
  const leaves = treePalette();
  for (const [x, z] of TREES) placeAt(still, leafTree(1.15, leaves), x, 0, z, x);
  for (let i = 0; i < BUSHES; i++) {
    const side = i % 2 ? 1 : -1;
    placeAt(
      still,
      sphere(0.45, fabric(pick(leaves)), 0, 0.3, 0, 1.2, 0.9, 1, 12),
      side * (10.2 + i * 0.4),
      0,
      -5.4 - (i % 3) * 0.3,
    );
  }
  LIGHT_POSTS.forEach((point, i) => {
    if (i === 0 || i === LIGHT_POSTS.length - 1) placeAt(still, lampPost(), point.x, 0, point.z);
  });
  const eaves = CAFE.wallZ + 0.3;
  still.add(
    lightString(LIGHT_POSTS[0], vec3(-0.4, 3.3, eaves), 15),
    lightString(vec3(0.4, 3.3, eaves), LIGHT_POSTS.at(-1), 15),
    lightString(vec3(-8.6, 3.35, eaves), vec3(-2.8, 3.35, eaves), 12),
    lightString(vec3(2.8, 3.35, eaves), vec3(8, 3.35, eaves), 11),
    bunting(vec3(-7.9, 2.95, eaves), vec3(-3, 2.95, eaves), 13),
  );
}

/** Toffee is part of the scenery: always there, never asked to do anything else. */
function hireBarista(g) {
  const barista = new Pet({
    ...BARISTA,
    ...BARISTA_NEEDS,
    tr: {},
    wear: { body: { id: 'apron', c: 0 } },
    loc: 'bistro',
  });
  barista.pos.set(BARISTA_SPOT.x, BARISTA_SPOT.y, BARISTA_SPOT.z);
  barista.free = true;
  barista.yaw = barista.wantYaw = 0;
  holdPose(barista, 'sit', 0, null);
  g.add(barista.root);
  return barista;
}

function buildCafe(g) {
  const ground = groundDisc(g, cobbles());
  ground.receiveShadow = true;
  g.add(woodenDeck());
  const still = new THREE.Group();
  buildStillParts(still);
  g.add(mergeScenery(still));
  const hearth = placeAt(g, fireplace(), FIREPLACE.x, 0, FIREPLACE.z);
  cafe.barista = hireBarista(g);
  const pit = placeAt(g, ballPit(), BALL_PIT.x, 0, BALL_PIT.z);
  const music = placeAt(g, jukebox(), JUKEBOX.x, 0, JUKEBOX.z, -0.3);
  const wall = placeAt(g, friendWall(cafeFriends().length), FRIEND_WALL.x + 0.1, 1.62, FRIEND_WALL.z);
  cafe.parts = { pit, music, wall, hearth };
}

/** Hangs up a picture for each friend made today. */
export function refreshFriendWall() {
  const g = OUTINGS.bistro.g;
  if (!g || !cafe.parts) return;
  g.remove(cafe.parts.wall);
  cafe.parts.wall = placeAt(g, friendWall(cafeFriends().length), FRIEND_WALL.x + 0.1, 1.62, FRIEND_WALL.z);
}

const FIRE = { flicker: 11, glow: [0.62, 0.3], glowSwing: 0.2, steamEvery: 2.6 };
let nextSteam = 0;

/** Flames, firelight, and steam from the coffee machine. */
function updateWarmth(dt) {
  const { fire, glows } = cafe.parts.hearth.userData;
  fire.children.forEach((flame, i) =>
    flame.scale.set(1 + swing(FIRE.flicker, 0.1, i), 0.85 + Math.abs(swing(6 + i, 0.3, i * 2)), 1),
  );
  glows.forEach((glow, i) => {
    glow.opacity = FIRE.glow[i] * (1 + swing(7, FIRE.glowSwing) * swing(2.3, 1, 1) + swing(13, 0.05));
  });
  if ((nextSteam -= dt) > 0) return;
  nextSteam = FIRE.steamEvery;
  emitParticles('smoke', vec3(-1.55, COUNTER.top + 0.55, COUNTER.z), 1, { z: 0.14, vy: 0.35 });
}

/** Toffee looks at whoever is nearest, and hops when there is something to celebrate. */
function updateBarista(dt) {
  const { barista } = cafe;
  const guest = session.selectedPet;
  const isPleased = clock.now < cafe.baristaCheersUntil;
  const isCloseBy = guest && Math.abs(guest.pos.x - BARISTA_SPOT.x) < NOTICES_WITHIN;
  barista.look = isCloseBy ? guest.headPos() : null;
  barista.wag = isPleased ? 1 : 0.3;
  barista.t = 99;
  barista.update(dt, clock.now);
}

function updateCafe(dt) {
  if (session.place !== 'yard' || session.outingKey !== 'bistro' || !cafe.parts) return;
  updateWarmth(dt);
  updateBarista(dt);
  const { lights, record } = cafe.parts.music.userData;
  if (cafe.isJukeboxOn) record.rotation.y += dt * RECORD_SPEED;
  lights.forEach((light, i) => {
    const beat = cafe.isJukeboxOn ? 0.62 + swing(9, 0.38, i * 1.6) : 0.75;
    light.opacity = beat;
    light.transparent = true;
  });
  for (const ball of cafe.parts.pit.userData.balls) {
    const { userData, position } = ball;
    if (!userData.lift) continue;
    userData.lift = Math.max(0, lerp(userData.lift, 0, ease(3, dt)) - dt * 0.05);
    position.y = userData.restY + userData.lift * Math.abs(swing(7, 1, position.x * 9));
  }
}

const seat = (table, side) => [table.x + side * SEAT_OFFSET, table.z + 0.12];
export const allSeats = () => TABLES.flatMap((table) => [seat(table, -1), seat(table, 1)]);

const bistroPlace = {
  n: 'Corner café',
  d: 'A crackling fire, story time, pupcakes to decorate and regulars to make friends with',
  hi: 'The Corner café! The fire is lit, and Toffee has your cups warming.',
  sky: IS_NIGHT ? '#54599a' : '#f6c9a0',
  keepsSky: true,
  fog: 14,
  far: 36,
  b: { x0: -CAFE.halfWidth + 0.5, x1: CAFE.halfWidth - 0.5, z0: CAFE.backZ, z1: CAFE.frontZ },
  grassReach: 0,
  obs: [
    [COUNTER.x, COUNTER.z, 0, 4.8, 0.9],
    ...TABLES.map(({ x, z }) => [x, z, 0, 0.8, 0.8]),
    [BALL_PIT.x, BALL_PIT.z, 0, 2.2, 2.1],
    [CUSHION_NEST.x, CUSHION_NEST.z, 0, 2.1, 1.5],
    [JUKEBOX.x, JUKEBOX.z, -0.3, 1, 0.5],
    [-2.95, -2.95, 0, 0.8, 0.4],
    [-9.4, 0.6, 0, 0.5, 1.4],
    [9.4, 0.6, 0, 0.5, 1.4],
  ],
  crit: [],
  mk: buildCafe,
};

const sniff = (label) => [label, 2, startsSpotAction('sniffO')];

const cafeSpots = () => [
  {
    n: 'Counter',
    h: [
      [-1.2, 0.8, COUNTER.z, 0.7],
      [0, 0.8, COUNTER.z, 0.7],
      [1.2, 0.8, COUNTER.z, 0.7],
    ],
    x: COUNTER.x,
    z: -2.6,
    a: [
      ['Say hello to Toffee', 2, startsActivity('chello')],
      ['Order something', 2, startsActivity('corder')],
      ['Decorate a pupcake', 2, startsActivity('cdecor')],
      ['Help behind the counter', 2, startsActivity('cshift')],
      ['Milk foam art', 2, startsActivity('cfoam')],
      sniff('Sniff the cakes'),
    ],
  },
  ...TABLES.map(({ x, z }, i) => ({
    n: i ? 'Blue table' : 'Pink table',
    h: [[x, 0.4, z, 0.5]],
    x,
    z,
    a: [
      ['Share a milkshake', 2, startsActivity('cshake')],
      ['Cakes for the table', 2, startsActivity('cparty')],
      sniff('Look for crumbs'),
    ],
  })),
  {
    n: 'Ball pit',
    h: [[BALL_PIT.x, 0.3, BALL_PIT.z, 1]],
    x: BALL_PIT.x,
    z: BALL_PIT.z + 0.6,
    a: [['Dive in', 2, startsActivity('cballs')], sniff('Sniff the balls')],
  },
  {
    n: 'Cat shelves',
    h: CAT_SHELVES.map(([x, y, z]) => [x, y, z, 0.42]),
    x: -4.5,
    z: -3,
    a: [
      ['Climb up', 2, startsActivity('cshelf')],
      ['Look up at them', 2, startsSpotAction('lookup')],
    ],
  },
  {
    n: 'Wall of friends',
    h: [[FRIEND_WALL.x + 0.1, 1.6, FRIEND_WALL.z, 0.75]],
    x: FRIEND_WALL.x,
    z: -2.7,
    a: [['See who you know', 2, startsActivity('cwall')]],
  },
  {
    n: 'Cushion nest',
    h: [[CUSHION_NEST.x, 0.3, CUSHION_NEST.z, 1]],
    x: CUSHION_NEST.x,
    z: CUSHION_NEST.z,
    a: [
      ['Tuck in under a blanket', 2, startsActivity('ctuck')],
      ['Curl up', 2, startsActivity('cnap')],
      sniff('Sniff the cushions'),
    ],
  },
  {
    n: 'Fireplace',
    h: [[FIREPLACE.x, 0.9, FIREPLACE.z + 0.3, 0.75]],
    x: FIREPLACE.x - 1.5,
    z: -2.6,
    a: [
      ['Toast biscuits', 2, startsActivity('ctoast')],
      ['Nap by the fire', 2, startsSpotAction('shade')],
    ],
    auto: ['shade'],
  },
  {
    n: 'Story corner',
    h: [
      [BOOKCASE.x, 0.7, BOOKCASE.z, 0.8],
      [STORY_CORNER.x, 0.1, STORY_CORNER.z, 0.8],
    ],
    x: STORY_CORNER.x,
    z: STORY_CORNER.z,
    a: [['Read a story together', 2, startsActivity('cstory')], sniff('Sniff the books')],
  },
  {
    n: 'Jukebox',
    h: [[JUKEBOX.x, 0.8, JUKEBOX.z, 0.6]],
    x: JUKEBOX.x,
    z: JUKEBOX.z + 0.2,
    a: [['Everybody dance', 2, startsActivity('cdance')], sniff('Sniff it')],
  },
];

export function setup() {
  OUTINGS.bistro = bistroPlace;
  updateCritters.extend(
    (base) =>
      function (dt) {
        base(dt);
        updateCafe(dt);
      },
  );
  inviteGuests.extend(
    (base) =>
      function () {
        base();
        if (session.place !== 'yard' || session.outingKey !== 'bistro') return;
        const own = petsHere().filter((pet) => !pet.isVisitor).length;
        const most = graphics.qualityReduction ? GUESTS.mostWhenSlow : GUESTS.most;
        inviteRegulars(CAFE_REGULARS, Math.min(most, Math.max(GUESTS.fewest, SEATS_FOR_EVERYBODY - own)), {
          area: { x0: -5, x1: 5, z0: 0.2, z1: randomBetween(2, 1.6) },
        });
      },
  );
  SPOTS_BY_PLACE.bistro = cafeSpots;
}
