/** All aboard the train, and round and round on the carousel. The whole family can come. */
import { celebrate, comeWithinReach, leapOnto, overTime, playNotes, walkAllTheWay } from '../activity-kit.js';
import { sound } from '../../audio/sound-effects.js';
import { ZOO, ZOO_X } from '../../config/zoo.js';
import { pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { gatherFamily, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { OUTINGS } from '../../outings/destinations.js';
import { CAROUSEL, saddleHeading, saddlePoint } from '../../outings/zoo/carousel.js';
import { BENDS, STATIONS } from '../../outings/zoo/railway.js';
import { TRAIN } from '../../outings/zoo/train.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

const TOUR = [
  [
    ZOO_X.giraffe,
    'giraffe',
    'On your side: giraffes. A giraffe’s tongue can be as long as a ruler and a half.',
  ],
  [ZOO_X.elephant, 'elephant', 'Elephants! They use their trunks to drink, dig, hug and shower.'],
  [BENDS.tunnel.x, null, 'Into the tunnel! Oooooooh…'],
  [ZOO_X.lion, 'lion', 'The lion naps for most of the day. Please admire quietly.'],
  [ZOO_X.carousel, null, 'There goes the carousel. Everybody wave!'],
  [BENDS.bridge.x, null, 'Up and over the bridge. Hold on to your ears.'],
  [ZOO_X.meerkat, 'meerkat', 'Meerkats take turns standing guard while everyone else digs.'],
  [BENDS.village.x, null, 'Toadstool Village. Nobody knows who lives there. They are very polite.'],
  [ZOO_X.penguin, 'penguin', 'Penguins: birds that swapped flying for swimming.'],
  [ZOO_X.redPanda, 'redPanda', 'Red pandas use that tail as a blanket.'],
];
const RIDE = {
  longest: 75,
  stopWithin: 0.25,
  slowWithin: 2.4,
  slowSpeed: 0.7,
  puffEvery: 0.32,
  tourWithin: 0.9,
  settle: 0.8,
};
const FAMILY_ON_TRAIN = 3;
/** Family further away than this stays where it is. */
const WITHIN_CALL = 12;
const GREET_WITHIN = 3.2;
const MOST_REPLIES = 4;
const HEART_HEIGHT = { giraffe: 3, elephant: 1.9 };
const LOW_HEART_HEIGHT = 0.8;
/** How far riders turn from the way they are going toward you, in radians. */
const TURN_TO_CAMERA = 0.62;
const HEART_PUFF_EVERY = 5;

const whistle = () => {
  sound.tone(740, 780, 0.28, 'triangle', 0.14);
  sound.tone(880, 920, 0.4, 'triangle', 0.14, 0.34);
};

/** Marks a pet as carried, so that its legs stay still. */
function settleIn(rider, pose) {
  rider.free = true;
  rider.ride = 1;
  holdPose(rider, pose, rider.wantYaw, null);
}

function* helpAboard(riders, standZ, seatOf) {
  for (const [i, rider] of riders.entries()) {
    const seat = seatOf(i);
    if (i) {
      const [x, z] = freeCell(seat.x, standZ);
      if (Math.hypot(rider.pos.x - x, rider.pos.z - z) > 1) walkTo(rider, x, z, true);
    }
  }
  yield untilStill(...riders);
  for (const [i, rider] of riders.entries()) {
    const seat = seatOf(i);
    comeWithinReach(rider, seat.x, standZ);
    rider.free = true;
    rider.leap(seat.x, seat.y, seat.z);
    yield seconds(0.3);
  }
  yield () => riders.every((rider) => !rider.leapArc);
}

function* helpDown(riders, z) {
  for (const rider of riders) {
    rider.ride = 0;
    const [toX, toZ] = freeCell(rider.pos.x, z);
    rider.leap(toX, 0, toZ);
    yield seconds(0.2);
  }
  yield () => riders.every((rider) => !rider.leapArc);
  for (const rider of riders) rider.free = false;
}

const letGo = (riders) => {
  for (const rider of riders) {
    rider.ride = 0;
    rider.free = false;
  }
};

/** Pets near a passing animal wave, and it waves back in its own way. */
function greetAnimals(riders) {
  const near = OUTINGS.zoo.crit.filter(
    (critter) => Math.abs(critter.o.position.x - riders[0].pos.x) < GREET_WITHIN,
  );
  for (const rider of riders) {
    rider.delight = 0.8;
    rider.open(0.25);
  }
  sound.voice(riders[0]);
  for (const critter of near.slice(0, MOST_REPLIES)) {
    const top = critter.o.position.clone();
    top.y += HEART_HEIGHT[critter.k] ?? LOW_HEART_HEIGHT;
    emitParticles('heart', top, 2);
  }
  say(
    near.length
      ? pick(['They waved back!', 'New friends, at full steam.', 'Somebody is very pleased to see you.'])
      : 'A tree waved back. Probably the wind.',
  );
}

export function* rideTrain(pet) {
  const { train } = OUTINGS.zoo;
  const isOutbound = train.distance < (STATIONS.gate + STATIONS.springs) / 2;
  const goal = isOutbound ? STATIONS.springs : STATIONS.gate;
  const heading = isOutbound ? 1 : -1;
  const carOf = (i) => train.cars[i + 1];
  const seatOf = (i) => carOf(i).localToWorld(vec3(0, TRAIN.seatHeight, 0));
  let crew = [];
  let riders = [pet];
  frameActivity(pet, () => {
    const { x, y, z } = carOf(0).position;
    return [x + heading * 0.35, y + 0.95, z - 0.3, 5.4, 5.8, 0.24, heading * 0.24];
  });
  setStatus(pet, 'riding the zoo train');
  try {
    train.driver = pet;
    train.homeward = null;
    train.speedGoal = 0;
    yield* walkAllTheWay(pet, seatOf(0).x, ZOO.backZ + 0.2);
    crew =
      pet === session.selectedPet
        ? gatherFamily(pet, FAMILY_ON_TRAIN).filter(({ q }) => Math.abs(q.pos.x - pet.pos.x) < WITHIN_CALL)
        : [];
    riders = [pet, ...crew.map(({ q }) => q)];
    yield* helpAboard(riders, ZOO.backZ + 0.2, seatOf);
    for (const rider of riders) settleIn(rider, 'sit');
    const keepSeated = () =>
      riders.forEach((rider, i) => {
        rider.pos.copy(seatOf(i));
        const along = -carOf(i).rotation.y + (heading > 0 ? 0 : Math.PI);
        // facing the way the train goes, turned a little toward the camera
        rider.yaw = rider.wantYaw = Math.atan2(Math.cos(along), Math.sin(along)) - heading * TURN_TO_CAMERA;
      });
    keepSeated();
    whistle();
    say(riders.length > 1 ? 'All aboard! Everybody has a tub to themselves.' : 'All aboard!');
    yield* overTime(1.2, keepSeated);

    let wish = null;
    const buttons = [
      ['Toot the whistle', () => (wish = 'toot')],
      ['Wave hello', () => (wish = 'wave')],
      ['Hop off here', () => (wish = 'stop')],
    ];
    if (pet === session.selectedPet) showGameButtons(buttons);
    train.speedGoal = heading * TRAIN.topSpeed;
    const seen = new Set();
    let nextPuff = 0;
    let puffs = 0;
    for (let time = 0; time < RIDE.longest && wish !== 'stop'; time += clock.frameSeconds) {
      const left = Math.abs(goal - train.distance);
      if (left < RIDE.stopWithin) break;
      if (left < RIDE.slowWithin) train.speedGoal = heading * RIDE.slowSpeed;
      keepSeated();
      const chimney = train.cars[0].localToWorld(vec3(0.26, 1.1, 0));
      if ((nextPuff -= clock.frameSeconds) < 0) {
        nextPuff = RIDE.puffEvery;
        const isHeart = ++puffs % HEART_PUFF_EVERY === 0;
        emitParticles(isHeart ? 'heart' : 'smoke', chimney, 1, { z: isHeart ? 0.16 : 0.26, vy: 0.7 });
        sound.tone(puffs % 2 ? 125 : 105, 85, 0.07, 'square', 0.025);
      }
      if (wish === 'toot') {
        whistle();
        emitParticles('smoke', chimney, 5, { z: 0.24, vy: 1 });
        emitParticles('note', chimney, 3);
        for (const rider of riders) rider.headTiltTimer = 0.9;
      }
      if (wish === 'wave') greetAnimals(riders);
      wish = null;
      for (const [x, key, text] of TOUR) {
        if (seen.has(x) || Math.abs(pet.pos.x - x) > RIDE.tourWithin) continue;
        seen.add(x);
        say(text);
        for (const rider of riders) {
          rider.look = key ? vec3(x, 1, -5.5) : null;
          rider.delight = 0.3;
        }
      }
      yield seconds(0);
    }
    hideGameButtons();
    const isAtEnd = Math.abs(goal - train.distance) < RIDE.slowWithin;
    train.speedGoal = 0;
    yield* overTime(RIDE.settle * (isAtEnd ? 1 : 2), keepSeated);
    whistle();
    yield* helpDown(riders, ZOO.backZ + 0.4);
    for (const rider of riders) changeNeed(rider, 'joy', 8);
    if (!isAtEnd) say(`${pet.data.name} hopped off to look around. The train rolls on to the station.`);
    else if (isOutbound)
      say('Springs Halt, end of the line! The train will take you back whenever you like.');
    else say('Gate Halt. Mind your tails, please.');
    yield* celebrate(pet, 8);
  } finally {
    hideGameButtons();
    letGo(riders);
    releaseCrew(crew);
    if (train.driver === pet) {
      train.speedGoal = 0;
      train.driver = null;
      train.homeward = goal;
    }
  }
}

const CAROUSEL_SECONDS = 18;
const SLOW_DOWN_SECONDS = 3.5;
const FAMILY_ON_CAROUSEL = 3;
const FASTER_STEP = 0.3;
const NOTE_SECONDS = 0.24;
const CAROUSEL_TUNE = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 880, 784, 698, 587];
/** Pets with their head higher than this ride in the shell. */
/** Getting a seat round to the front: how close is close enough (cosine), and how long to try. */
const FRONT = { near: 0.965, seconds: 14, brake: 0.2 };
const TALLEST_ON_SADDLE = 0.85;

/** Seats for everyone: tall pets take the shell, the rest the painted animals closest to the front. */
function chooseSeats(carousel, riders) {
  const depth = (seat) => seat.getWorldPosition(vec3(0, 0, 0)).z;
  const [shell, ...saddles] = carousel.seats;
  saddles.sort((a, b) => depth(b) - depth(a));
  let isShellFree = true;
  const seated = [];
  for (const rider of riders) {
    const isTall = rider.headPos().y > TALLEST_ON_SADDLE;
    if (isTall && !isShellFree) continue;
    seated.push([rider, isTall ? shell : saddles.shift()]);
    if (isTall) isShellFree = false;
  }
  return seated;
}

/** Eases the turntable round until the chosen seat is at the front. */
function* bringToFront(carousel, seat) {
  carousel.speedGoal = CAROUSEL.speed.ride * 0.8;
  const isInFront = () => Math.cos(carousel.turn + seat.userData.turn) > FRONT.near;
  for (let time = 0; time < FRONT.seconds && !isInFront(); time += clock.frameSeconds) yield seconds(0);
  carousel.speedGoal = 0;
  carousel.speed *= FRONT.brake;
  yield seconds(0.6);
}

export function* rideCarousel(pet) {
  const { carousel } = OUTINGS.zoo;
  const edgeZ = CAROUSEL.z + CAROUSEL.radius;
  let crew = [];
  let riders = [pet];
  frameActivity(pet, () => [CAROUSEL.x, 1.6, CAROUSEL.z, 6, 7.2, 0.19, 0]);
  setStatus(pet, 'on the carousel');
  try {
    yield* walkAllTheWay(pet, CAROUSEL.x, ZOO.backZ + 0.2);
    crew =
      pet === session.selectedPet
        ? gatherFamily(pet, FAMILY_ON_CAROUSEL).filter(({ q }) => Math.abs(q.pos.x - pet.pos.x) < WITHIN_CALL)
        : [];
    const everybody = [pet, ...crew.map(({ q }) => q)];
    everybody
      .slice(1)
      .forEach((rider, i) =>
        walkTo(rider, ...freeCell(CAROUSEL.x + (i % 2 ? -1 : 1) * (0.9 + i * 0.45), ZOO.backZ + 0.3), true),
      );
    holdPose(pet, 'sit', Math.PI);
    const seated = chooseSeats(carousel, everybody);
    riders = seated.map(([rider]) => rider);
    yield* bringToFront(carousel, seated[0][1]);
    yield untilStill(...riders);
    // your pet hops onto the deck and then into the saddle, and the others follow close behind
    for (const [i, [rider, seat]] of seated.entries()) {
      const spot = saddlePoint(seat);
      if (!i)
        yield* leapOnto(
          rider,
          CAROUSEL.x + Math.sign(spot.x - CAROUSEL.x) * 0.35,
          CAROUSEL.deckHeight,
          edgeZ - 0.12,
        );
      comeWithinReach(rider, spot.x, ZOO.backZ + 0.3);
      rider.free = true;
      rider.leap(spot.x, spot.y, spot.z);
      yield seconds(0.35);
    }
    yield () => riders.every((rider) => !rider.leapArc);
    for (const [rider, seat] of seated) {
      settleIn(rider, seat.userData.isShell ? 'lie' : 'sit');
      rider.wantYaw = rider.yaw = saddleHeading(carousel, seat);
    }
    sound.pop();
    const keepSeated = () => {
      for (const [rider, seat] of seated) {
        rider.pos.copy(saddlePoint(seat));
        rider.yaw = rider.wantYaw = saddleHeading(carousel, seat);
      }
    };
    say('Hold on tight!');
    carousel.speedGoal = CAROUSEL.speed.ride;
    let wish = null;
    if (pet === session.selectedPet)
      showGameButtons([
        ['Faster!', () => (wish = 'faster')],
        ['Wheee!', () => (wish = 'cheer')],
      ]);
    let nextTune = 0;
    for (let time = 0; time < CAROUSEL_SECONDS; time += clock.frameSeconds) {
      keepSeated();
      if ((nextTune -= clock.frameSeconds) < 0) {
        nextTune = CAROUSEL_TUNE.length * NOTE_SECONDS;
        playNotes(CAROUSEL_TUNE, NOTE_SECONDS, 0.07);
        emitParticles('note', pet.headPos(), 2);
      }
      if (wish === 'faster') {
        carousel.speedGoal = Math.min(CAROUSEL.speed.fastest, carousel.speedGoal + FASTER_STEP);
        sound.tone(500, 900, 0.3, 'triangle', 0.1);
        say(
          carousel.speedGoal < CAROUSEL.speed.fastest
            ? 'Faster!'
            : 'That is as fast as it goes. Ears are flapping.',
        );
      }
      if (wish === 'cheer') {
        for (const rider of riders) {
          rider.delight = 1;
          rider.open(0.35);
          emitParticles('star', rider.headPos(), 2);
        }
        sound.voice(pet);
      }
      wish = null;
      if (time > CAROUSEL_SECONDS - SLOW_DOWN_SECONDS) {
        if (session.gameButtons) hideGameButtons();
        carousel.speedGoal = CAROUSEL.speed.idle;
      }
      yield seconds(0);
    }
    // round to the front again, then everybody off
    carousel.speedGoal = CAROUSEL.speed.ride * 0.6;
    const ownSeat = seated[0][1];
    for (
      let time = 0;
      time < FRONT.seconds && Math.cos(carousel.turn + ownSeat.userData.turn) < FRONT.near;
      time += clock.frameSeconds
    ) {
      keepSeated();
      yield seconds(0);
    }
    carousel.speedGoal = 0;
    carousel.speed *= FRONT.brake;
    yield* overTime(0.6, keepSeated);
    yield* helpDown(riders, ZOO.backZ + 0.3);
    for (const rider of riders) changeNeed(rider, 'joy', 8);
    pet.headTiltTimer = 1.6;
    pet.headTiltAngle = 0.4;
    say(`${pet.data.name} is a tiny bit dizzy, and wants to go again.`);
    yield* celebrate(pet, 10);
  } finally {
    hideGameButtons();
    letGo(riders);
    releaseCrew(crew);
    carousel.speedGoal = CAROUSEL.speed.idle;
  }
}
