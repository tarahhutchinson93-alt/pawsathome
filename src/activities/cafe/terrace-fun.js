/** Cakes for everybody, dancing, the ball pit, the shelves and a nap. */
import { celebrate, leapDown, leapOnto, walkAllTheWay } from '../activity-kit.js';
import { clearAway, growFriendship, ringBell, serve } from './cafe-kit.js';
import { sound } from '../../audio/sound-effects.js';
import { CAFE_MENU } from '../../config/cafe.js';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { HALF_PI, chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera, gatherFamily } from '../../outings/beach.js';
import { BALL_PIT, CAT_SHELVES, CUSHION_NEST, JUKEBOX, TABLES } from '../../outings/cafe/furnishings.js';
import { angleTo, setStatus, slumber } from '../../pets/behavior/furniture-use.js';
import { POSES } from '../../pets/pet.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { noseReach } from '../../pets/social/together.js';
import { saveGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { cafe } from '../../state/cafe.js';
import { clock } from '../../state/clock.js';

const PUPCAKE = CAFE_MENU.find((item) => item.key === 'pupcake');
const PARTY_SIZE = 5;
const PARTY_BITES = 6;
const CAKE_ARC = 3.4;
const FRIENDSHIP = { cakes: 0.6, dancing: 0.4 };
const SPLASH = { jump: 0.9, wriggle: 0.6, reach: 0.6 };

export function* cakesForTheTable(pet) {
  const crew = gatherFamily(pet, PARTY_SIZE - 1);
  const party = [pet, ...crew.map((member) => member.q)];
  const cakes = [];
  const table = TABLES[pet.pos.x < 0 ? 0 : 1];
  const center = vec3(table.x, 0, table.z + 1.45);
  try {
    frameActivity(pet, () => [center.x, 0.4, center.z - 0.2, party.length > 3 ? 5 : 4, 4.6, 0.42, 0]);
    const places = party.map((_, i) => {
      const turn = party.length === 1 ? 0 : Math.PI + (i / (party.length - 1) - 0.5) * CAKE_ARC;
      return [center.x + Math.sin(turn) * 0.62, center.z + Math.cos(turn) * 0.36, turn];
    });
    party.forEach((guest, i) => {
      const [x, z, turn] = places[i];
      const reach = noseReach(guest) + 0.12;
      setStatus(guest, 'at a cake party');
      walkTo(guest, ...freeCell(x + Math.sin(turn) * reach, z + Math.cos(turn) * reach), true);
    });
    yield untilStill(...party);
    ringBell();
    for (const [i, guest] of party.entries()) {
      cakes.push(serve(PUPCAKE, places[i][0], places[i][1], 0));
      holdPose(guest, 'sit', angleTo(guest, cakes[i].position), cakes[i].position);
      sound.pop();
      yield seconds(0.3);
    }
    say(`Cakes for the whole table! On three. One… two…`);
    yield seconds(2.2);
    sound.yay();
    for (let bite = 0; bite < PARTY_BITES; bite++) {
      party.forEach((guest, i) => {
        holdPose(guest, 'eat', angleTo(guest, cakes[i].position), null);
        guest.open(0.15);
        cakes[i].scale.y = 1 - (bite + 1) * 0.12;
      });
      sound.crunch();
      yield seconds(0.42);
    }
    for (const guest of party) {
      changeNeed(guest, 'food', PUPCAKE.food);
      changeNeed(guest, 'joy', 12);
      holdPose(guest, 'sit', angleTowardCamera(guest), null);
      guest.delight = 0.8;
      emitParticles('heart', guest.headPos(), 2);
    }
    for (const { q } of crew) growFriendship(pet, q, FRIENDSHIP.cakes);
    say(
      pick([
        'There is icing on every single nose.',
        'Not one crumb survived.',
        'The table has asked for a second round.',
      ]),
    );
    yield seconds(2.8);
    saveGame();
  } finally {
    cakes.forEach(clearAway);
    releaseCrew(crew);
  }
}

const DANCE_SECONDS = 13;
const BEAT = 0.46;
const DANCE_TUNE = [523, 659, 784, 659, 698, 880, 784, 587];
const BASS = [131, 131, 175, 196];

const DANCE_MOVES = [
  (dancer) => dancer.hop(0.16),
  (dancer) => holdPose(dancer, 'bow', dancer.yaw),
  (dancer) => holdPose(dancer, 'beg', dancer.yaw),
  (dancer) => {
    if (dancer.model.cat) dancer.wantYaw += HALF_PI;
    else dancer.spinT = 1;
  },
  (dancer) => {
    dancer.wiggleTimer = BEAT * 1.6;
  },
];

export function* jukeboxDance(pet) {
  const crew = gatherFamily(pet, PARTY_SIZE - 1);
  const dancers = [pet, ...crew.map((member) => member.q)];
  try {
    frameActivity(pet, () => [JUKEBOX.x - 1.5, 0.55, -0.9, 5, 5.2, 0.24, 0]);
    setStatus(pet, 'choosing a song');
    dancers
      .slice(1)
      .forEach((dancer, i) =>
        walkTo(dancer, ...freeCell(JUKEBOX.x - 0.3 - i * 1.05, 0.2 + (i % 2) * 0.95), true),
      );
    yield* walkAllTheWay(pet, JUKEBOX.x - 0.6, JUKEBOX.z + 1);
    holdPose(pet, 'five', angleTo(pet, vec3(JUKEBOX.x, 0, JUKEBOX.z)));
    yield seconds(0.6);
    sound.pop();
    cafe.isJukeboxOn = true;
    say('Everybody up!');
    yield seconds(0.7);
    const facing = dancers.map(() => randomBetween(0.5, -0.5));
    for (let beat = 0; beat * BEAT < DANCE_SECONDS; beat++) {
      const note = DANCE_TUNE[(beat * 3 + (beat >> 2)) % DANCE_TUNE.length];
      sound.tone(note, note, BEAT * 0.8, 'triangle', 0.1);
      sound.tone(note * 1.5, note * 1.5, BEAT * 0.4, 'triangle', 0.05, BEAT / 2);
      sound.tone(BASS[(beat >> 1) % BASS.length], BASS[(beat >> 1) % BASS.length], BEAT * 0.7, 'sine', 0.14);
      dancers.forEach((dancer, i) => {
        if ((beat + i) % 2) return;
        holdPose(dancer, 'stand', facing[i]);
        dancer.wag = 0.8;
        pick(DANCE_MOVES)(dancer);
      });
      if (beat % 3 === 0) emitParticles('note', pick(dancers).headPos(), 1);
      yield BEAT;
    }
    for (const dancer of dancers) {
      changeNeed(dancer, 'joy', 12);
      changeNeed(dancer, 'energy', -4);
      holdPose(dancer, dancer.model.cat ? 'sit' : 'lie', angleTowardCamera(dancer));
      dancer.delight = 0.8;
    }
    for (const { q } of crew) growFriendship(pet, q, FRIENDSHIP.dancing);
    say('What a dance floor. The jukebox takes a bow.');
    yield seconds(2.4);
  } finally {
    cafe.isJukeboxOn = false;
    releaseCrew(crew);
  }
}

const PIT_SECONDS = 7;
const PIT_FLOOR = 0.1;

const stirBalls = (x, z, strength) => {
  for (const ball of cafe.parts.pit.userData.balls) {
    const distance = Math.hypot(ball.position.x + BALL_PIT.x - x, ball.position.z + BALL_PIT.z - z);
    if (distance < SPLASH.reach)
      ball.userData.lift = Math.max(ball.userData.lift ?? 0, strength * (1 - distance));
  }
};

export function* diveInBallPit(pet) {
  frameActivity(pet, () => [BALL_PIT.x + 0.2, 0.4, BALL_PIT.z, 3.2, 4, 0.45, 0.15]);
  setStatus(pet, 'eyeing the ball pit');
  yield* walkAllTheWay(pet, BALL_PIT.x + 0.3, BALL_PIT.z + BALL_PIT.radius + 0.85);
  holdPose(pet, 'crouch', angleTo(pet, vec3(BALL_PIT.x, 0, BALL_PIT.z)));
  pet.wiggleTimer = 0.9;
  yield seconds(1);
  yield* leapOnto(pet, BALL_PIT.x, PIT_FLOOR, BALL_PIT.z);
  sound.pop();
  stirBalls(pet.pos.x, pet.pos.z, SPLASH.jump);
  setStatus(pet, 'somewhere in the ball pit');
  const start = clock.now;
  while (clock.now - start < PIT_SECONDS) {
    const move = pick(['dig', 'bow', 'dig', 'crouch']);
    holdPose(pet, move, pet.yaw + randomBetween(1.4, -1.4), null);
    stirBalls(pet.pos.x, pet.pos.z, SPLASH.wriggle);
    sound.tone(randomBetween(620, 420), 700, 0.05, 'sine', 0.05);
    if (chance(0.3)) pet.hop(0.16);
    yield randomBetween(0.9, 0.5);
  }
  yield* leapDown(pet, BALL_PIT.x + 0.4, BALL_PIT.z + BALL_PIT.radius + 0.9);
  changeNeed(pet, 'energy', -3);
  say(
    pick([
      `${pet.data.name} came out with one ball, and will not discuss it.`,
      `Ball count: 119. ${pet.data.name} looks innocent.`,
      'In, under, over and out.',
    ]),
  );
  yield* celebrate(pet, 14);
}

const TALLEST_ON_SHELVES = 0.62;

export function* climbCatShelves(pet) {
  const [lowX, , lowZ] = CAT_SHELVES[0];
  frameActivity(pet, () => [lowX + 0.6, 1.1, lowZ + 0.6, 3.2, 4.6, 0.16, 0]);
  setStatus(pet, 'looking up');
  yield* walkAllTheWay(pet, lowX + 0.2, -2.6);
  holdPose(pet, 'sit', Math.PI, vec3(lowX, 1.7, lowZ));
  yield seconds(1.1);
  if (!pet.model.cat && pet.headPos().y > TALLEST_ON_SHELVES) {
    holdPose(pet, 'reach', Math.PI, vec3(lowX, 1.2, lowZ));
    yield seconds(1.6);
    if (!pet.model.cat) sound.voice(pet);
    say(`${pet.data.name} is a bit big for the shelves, and is supervising from down here.`);
    yield* celebrate(pet, 6);
    return;
  }
  const climb = pet.model.cat ? CAT_SHELVES : CAT_SHELVES.slice(0, 1);
  for (const [x, y, z] of climb) {
    holdPose(pet, 'crouch', angleTo(pet, vec3(x, 0, z)), vec3(x, y + 0.2, z));
    yield seconds(0.5);
    yield* leapOnto(pet, x, y + 0.015, z + 0.02);
    holdPose(pet, 'sit', 0.2, null);
    yield seconds(0.7);
  }
  holdPose(pet, 'loaf', 0.3, null);
  pet.slowBlink();
  say(
    pet.model.cat
      ? `${pet.data.name} has the best seat in the house.`
      : `${pet.data.name} is officially part cat.`,
  );
  yield seconds(5);
  for (const [x, y, z] of climb.slice(0, -1).reverse()) yield* leapOnto(pet, x, y + 0.015, z + 0.02);
  yield* leapDown(pet, lowX + 0.3, -2.5);
  yield* celebrate(pet, 12);
}

export function* napInCushions(pet) {
  const x = CUSHION_NEST.x + randomBetween(0.35, -0.35);
  setStatus(pet, 'testing the cushions');
  yield* walkAllTheWay(pet, x, CUSHION_NEST.z + 1.2);
  yield* leapOnto(pet, x, 0.17, CUSHION_NEST.z - 0.02);
  holdPose(pet, 'knead' in POSES ? 'knead' : 'dig', 0.3);
  yield seconds(1.4);
  yield* slumber(pet, randomBetween(16, 11), 0.35);
  pet.sideRollAngle = 0;
  yield* leapDown(pet, x, CUSHION_NEST.z + 1.25);
  yield* celebrate(pet, 6);
}
