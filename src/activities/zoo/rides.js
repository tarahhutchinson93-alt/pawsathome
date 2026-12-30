/** All aboard the train, and round and round on the carousel. */
import { celebrate, leapDown, leapOnto, playNotes, walkAllTheWay } from '../activity-kit.js';
import { sound } from '../../audio/sound-effects.js';
import { ZOO, ZOO_X } from '../../config/zoo.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { OUTINGS } from '../../outings/destinations.js';
import { CAROUSEL, TRAIN } from '../../outings/zoo/rides.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

const TOUR = [
  [ZOO_X.giraffe, 'On your side: giraffes. A giraffe’s tongue can be as long as a ruler and a half.'],
  [ZOO_X.elephant, 'Elephants! They use their trunks to drink, dig, hug and shower.'],
  [ZOO_X.lion, 'The lion naps for most of the day. Please admire quietly.'],
  [ZOO_X.meerkat, 'Meerkats take turns standing guard while everyone else digs.'],
  [ZOO_X.penguin, 'Penguins: birds that swapped flying for swimming.'],
  [ZOO_X.redPanda, 'Red pandas use that tail as a blanket.'],
];
const RIDE_LIMIT_SECONDS = 40;
const RIDE = {
  stopWithin: 0.25,
  slowWithin: 2.4,
  slowSpeed: 0.7,
  puffEvery: 0.35,
  tourWithin: 0.8,
  settle: 0.8,
};
const CAROUSEL_SECONDS = 12;
const CAROUSEL_IDLE_SPEED = 0.18;
const NOTE_SECONDS = 0.24;
const CAROUSEL_TUNE = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047];

const whistle = () => {
  sound.tone(740, 780, 0.28, 'triangle', 0.14);
  sound.tone(880, 920, 0.4, 'triangle', 0.14, 0.34);
};

/** The first free carriage, counting from the engine. */
const freeCarriage = (train) => (train.riders?.[1] ? 2 : 1);

export function* rideTrain(pet) {
  const { train } = OUTINGS.zoo;
  const isForward = train.x < 0;
  const goalX = isForward ? TRAIN.endX : TRAIN.stationX;
  const carriage = freeCarriage(train);
  const car = train.cars[carriage];
  const seatY = TRAIN.seatHeight + 0.05;
  const isDriving = () => pet.script && train.driver === pet;
  frameActivity(pet, () => [car.position.x, 0.95, ZOO.railZ - 0.7, 5.2, 6, 0.2, isForward ? 0.22 : -0.22]);
  setStatus(pet, 'riding the zoo train');
  try {
    train.driver = pet;
    train.riders = { [carriage]: pet };
    yield* walkAllTheWay(pet, car.position.x, ZOO.backZ + 0.2);
    yield* leapOnto(pet, car.position.x, seatY, ZOO.railZ);
    holdPose(pet, 'sit', isForward ? 1.1 : -1.1, null);
    whistle();
    say('All aboard!');
    yield seconds(1.2);
    train.speedGoal = isForward ? TRAIN.topSpeed : -TRAIN.topSpeed;
    let nextPuff = 0;
    const seen = new Set();
    for (
      let time = 0;
      time < RIDE_LIMIT_SECONDS && Math.abs(goalX - train.x) > RIDE.stopWithin;
      time += clock.frameSeconds
    ) {
      if (Math.abs(goalX - train.x) < RIDE.slowWithin)
        train.speedGoal = Math.sign(goalX - train.x) * RIDE.slowSpeed;
      pet.pos.set(car.position.x, seatY, ZOO.railZ);
      if ((nextPuff -= clock.frameSeconds) < 0) {
        nextPuff = RIDE.puffEvery;
        emitParticles('smoke', vec3(train.x + 0.34, 1.1, ZOO.railZ), 1, { z: 0.24, vy: 0.7 });
        sound.tone(120, 90, 0.07, 'square', 0.03);
      }
      for (const [x, text] of TOUR) {
        if (!seen.has(x) && Math.abs(pet.pos.x - x) < RIDE.tourWithin) {
          seen.add(x);
          say(text);
          pet.look = vec3(x, 1, -5.5);
          pet.delight = 0.3;
        }
      }
      yield seconds(0);
    }
    train.speedGoal = 0;
    for (let time = 0; time < RIDE.settle; time += clock.frameSeconds) {
      pet.pos.x = car.position.x;
      yield seconds(0);
    }
    whistle();
    yield* leapDown(pet, car.position.x, ZOO.backZ + 0.4);
    changeNeed(pet, 'joy', 6);
    say(
      isForward ? 'End of the line! The train will take you back whenever you like.' : 'Back at the station.',
    );
    yield* celebrate(pet, 8);
  } finally {
    if (isDriving() || train.driver === pet) {
      train.speedGoal = 0;
      train.driver = null;
      train.riders = null;
    }
  }
}

export function* rideCarousel(pet) {
  const { carousel } = OUTINGS.zoo;
  frameActivity(pet, () => [CAROUSEL.x, 1.35, CAROUSEL.z, 4.6, 6.4, 0.2, 0]);
  setStatus(pet, 'on the carousel');
  try {
    yield* walkAllTheWay(pet, CAROUSEL.x, ZOO.backZ + 0.2);
    carousel.speedGoal = 0;
    holdPose(pet, 'sit', Math.PI);
    yield seconds(1.2);
    const seat = nearestSeat(carousel);
    const seatPoint = () => seat.localToWorld(vec3(0, seat.children[0].position.y + 0.6, 0));
    const spot = seatPoint();
    yield* leapOnto(pet, CAROUSEL.x, CAROUSEL.deckHeight, CAROUSEL.z + CAROUSEL.radius + 0.1);
    yield* leapOnto(pet, spot.x, spot.y, spot.z);
    holdPose(pet, 'loaf', null, null);
    carousel.speedGoal = CAROUSEL.topSpeed;
    say('Hold on tight!');
    playNotes(CAROUSEL_TUNE, NOTE_SECONDS, 0.07);
    let nextTune = CAROUSEL_TUNE.length * NOTE_SECONDS;
    for (let time = 0; time < CAROUSEL_SECONDS; time += clock.frameSeconds) {
      pet.pos.copy(seatPoint());
      pet.yaw = pet.wantYaw = carousel.turn + seat.rotation.y + Math.PI / 2;
      if ((nextTune -= clock.frameSeconds) < 0) {
        nextTune = CAROUSEL_TUNE.length * NOTE_SECONDS;
        playNotes(CAROUSEL_TUNE, NOTE_SECONDS, 0.07);
        emitParticles('note', pet.headPos(), 2);
        pet.delight = 0.4;
      }
      if (time > CAROUSEL_SECONDS - 2) carousel.speedGoal = 0;
      yield seconds(0);
    }
    yield* leapOnto(pet, CAROUSEL.x, CAROUSEL.deckHeight, CAROUSEL.z + CAROUSEL.radius + 0.1);
    yield* leapDown(pet, CAROUSEL.x, ZOO.backZ + 0.3);
    pet.headTiltTimer = 1.6;
    pet.headTiltAngle = 0.4;
    say(`${pet.data.name} is a tiny bit dizzy, and wants to go again.`);
    yield* celebrate(pet, 12);
  } finally {
    carousel.speedGoal = CAROUSEL_IDLE_SPEED;
  }
}

/** The mount closest to the front. */
function nearestSeat(carousel) {
  const depth = (seat) => seat.getWorldPosition(vec3(0, 0, 0)).z;
  return carousel.seats.reduce((best, seat) => (depth(seat) > depth(best) ? seat : best));
}
