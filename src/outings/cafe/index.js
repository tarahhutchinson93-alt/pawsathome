/** The Corner café: a sunny terrace where pets eat, drink and make friends. */
import { CAFE, CAFE_REGULARS } from '../../config/cafe.js';
import { ease, lerp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { swing } from '../../engine/idle-motion.js';
import { IS_NIGHT, placeAt, treePalette } from '../../engine/renderer.js';
import { sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { petsHere } from '../../house/travel.js';
import { SPOTS_BY_PLACE, startsActivity, startsSpotAction } from '../../input/tap-targets.js';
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
import { savedGame } from '../../save/game-save.js';
import { cafe } from '../../state/cafe.js';
import { graphics } from '../../state/graphics.js';
import { session } from '../../state/session.js';

/** Your own pets come first; the more of them there are, the fewer guests. */
const SEATS_FOR_EVERYBODY = 7;
const GUESTS = { fewest: 2, most: 4, mostWhenSlow: 3 };
const RECORD_SPEED = 3.2;

/** How many café regulars any of your pets has got to know. */
export const cafeFriends = () =>
  CAFE_REGULARS.filter(({ id }) =>
    Object.entries(savedGame.bond).some(([key, points]) => points >= 1 && key.split('+').includes(id)),
  );

function buildCafe(g) {
  const ground = groundDisc(g, cobbles());
  ground.receiveShadow = true;
  townHouses(g);
  placeAt(g, cafeBuilding(), 0, 0, CAFE.wallZ);
  placeAt(g, serviceCounter(), COUNTER.x, 0, COUNTER.z);
  TABLES.forEach(({ x, z }, i) => placeAt(g, terraceTable(i ? '#8ec9cf' : '#f3b0a0'), x, 0, z));
  const pit = placeAt(g, ballPit(), BALL_PIT.x, 0, BALL_PIT.z);
  placeAt(g, cushionNest(), CUSHION_NEST.x, 0, CUSHION_NEST.z);
  placeAt(g, catShelves(), 0, 0, 0);
  const music = placeAt(g, jukebox(), JUKEBOX.x, 0, JUKEBOX.z, -0.3);
  placeAt(g, menuBoard(), -2.95, 0, -2.95, 0.3);
  const wall = placeAt(g, friendWall(cafeFriends().length), FRIEND_WALL.x + 0.1, 1.62, FRIEND_WALL.z);
  for (const [x, z] of [
    [-6.1, -3.6],
    [-9.4, 0.6],
    [9.4, 0.6],
  ])
    placeAt(g, flowerBox(), x, 0, z, Math.abs(x) > 9 ? Math.PI / 2 : 0);
  LIGHT_POSTS.forEach((point, i) => {
    if (i === 0 || i === LIGHT_POSTS.length - 1) placeAt(g, lampPost(), point.x, 0, point.z);
  });
  g.add(lightString(LIGHT_POSTS[0], vec3(-0.4, 3.3, CAFE.wallZ + 0.3), 13));
  g.add(lightString(vec3(0.4, 3.3, CAFE.wallZ + 0.3), LIGHT_POSTS.at(-1), 13));
  const leaves = treePalette();
  for (const [x, z] of [
    [-11.4, -4],
    [11.4, -4.2],
    [-13.6, -1.6],
    [13.8, -1.4],
  ])
    placeAt(g, leafTree(1.15, leaves), x, 0, z, x);
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1;
    placeAt(
      g,
      sphere(0.45, fabric(pick(leaves)), 0, 0.3, 0, 1.2, 0.9, 1, 12),
      side * (10.2 + i * 0.4),
      0,
      -5.4 - (i % 3) * 0.3,
    );
  }
  cafe.parts = { pit, music, wall };
}

/** Hangs up a picture for each friend made today. */
export function refreshFriendWall() {
  const g = OUTINGS.bistro.g;
  if (!g || !cafe.parts) return;
  g.remove(cafe.parts.wall);
  cafe.parts.wall = placeAt(g, friendWall(cafeFriends().length), FRIEND_WALL.x + 0.1, 1.62, FRIEND_WALL.z);
}

function updateCafe(dt) {
  if (session.place !== 'yard' || session.outingKey !== 'bistro' || !cafe.parts) return;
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
  d: 'Puppuccinos, pupcakes, a ball pit and regulars to make friends with',
  hi: 'The Corner café! Something smells wonderful, and there are new faces to meet.',
  sky: IS_NIGHT ? '#54599a' : '#bfe0ee',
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
      ['Order something', 2, startsActivity('corder')],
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
    a: [['Curl up', 2, startsActivity('cnap')], sniff('Sniff the cushions')],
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
