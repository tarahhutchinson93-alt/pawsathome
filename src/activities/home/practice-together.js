/** Practicing with a pet with special needs: a few minutes that make every day easier. */
import { ACTIVITIES } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { EVERYDAY, PRACTICE_NAMES } from '../../config/care-gear.js';
import { REWARDS } from '../../config/rewards.js';
import { pick, vec3 } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { matte } from '../../engine/materials.js';
import { group, roundedBox } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera, hideGameButtons } from '../../outings/beach.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { scentPad } from '../../pets/care/care-gear.js';
import { HAND_SIGNS } from '../../pets/care/cues.js';
import { tricksFor } from '../../pets/care/petting.js';
import { careOf } from '../../pets/care/special-needs.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { saveGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { celebrate, clearTheView, shuffled, tapInTime, walkAllTheWay } from '../activity-kit.js';
import { pickOne } from '../outings/countryside-activities.js';

const ROUNDS = 3;
const HOP = 0.08;
const PAUSE = { short: 0.7, medium: 1.2, long: 1.8, listening: 3 };
const HEAD_TILT = { seconds: 1.4, angle: 0.35 };
const CELEBRATION = 12;

const putAway = (model) => {
  scene.remove(model);
  model.traverse((o) => o.geometry?.dispose());
};

/* ---------- water walking: legs, wheels and wobbles ---------- */

const TANK = {
  x: 0,
  z: 0.35,
  width: 2.1,
  depth: 1.05,
  height: 0.95,
  spare: 0.5,
  fill: 0.85,
  clearance: 1.5,
  floor: 0.08,
};
const PACE = { brisk: 0.85, tiring: 0.3, walkSeconds: 2.4, cheerWithin: 2.6, splashChance: 0.08 };

function waterTank(waterHeight, length) {
  const width = Math.max(TANK.width, length + TANK.spare);
  const clear = (color, opacity) => matte(color, { transparent: true, opacity, depthWrite: false });
  const frame = matte('#5f8a86');
  const water = roundedBox(
    width - 0.08,
    waterHeight,
    TANK.depth - 0.06,
    0.02,
    clear('#7cc6e6', 0.42),
    0,
    waterHeight / 2 + 0.05,
    0,
  );
  const tank = group(
    roundedBox(width + 0.1, 0.07, TANK.depth + 0.1, 0.03, frame, 0, 0.035, 0),
    roundedBox(width - 0.1, 0.02, TANK.depth - 0.15, 0.008, matte('#4a5560'), 0, 0.075, 0),
    roundedBox(width, TANK.height, 0.025, 0.01, clear('#dff4fb', 0.22), 0, TANK.height / 2, TANK.depth / 2),
    roundedBox(width, TANK.height, 0.025, 0.01, clear('#dff4fb', 0.35), 0, TANK.height / 2, -TANK.depth / 2),
    water,
  );
  for (const x of [-width / 2, width / 2])
    for (const z of [-TANK.depth / 2, TANK.depth / 2])
      tank.add(roundedBox(0.06, TANK.height + 0.04, 0.06, 0.02, frame, x, TANK.height / 2, z));
  return tank;
}

function* waterWalking(pet) {
  const bodyHeight = pet.model.H * pet.root.scale.x;
  const tank = waterTank(bodyHeight * TANK.fill, (pet.model.L + pet.model.hs * 2) * pet.root.scale.x);
  let cheered = 0;
  const splash = () => {
    emitParticles('drop', vec3(pet.pos.x + 0.2, bodyHeight * 0.85, pet.pos.z), 2, { z: 0.06, g: 3 });
  };
  function* walk(speed, duration) {
    pet.forcedSpeed = speed;
    for (let time = 0; time < duration; time += clock.frameSeconds) {
      pet.pos.set(TANK.x, 0.08, TANK.z);
      if (Math.random() < PACE.splashChance) splash();
      yield seconds(0);
    }
  }
  try {
    frameActivity(pet, () => [TANK.x, 0.45, TANK.z, 3, 3.6, 0.24, 0.2]);
    clearTheView(TANK.x, TANK.z, TANK.clearance, [pet]);
    yield* walkAllTheWay(pet, TANK.x - 1.2, TANK.z);
    tank.position.set(TANK.x, 0, TANK.z);
    scene.add(tank);
    say('Warm water carries the weight, so every step is easier.');
    pet.free = true;
    pet.leap(TANK.x, TANK.floor, TANK.z);
    yield () => !pet.leapArc;
    sound.splash();
    holdPose(pet, 'stand', HALF_PI, null);
    pet.mill = 1;
    for (let round = 0; round < ROUNDS; round++) {
      yield* walk(PACE.brisk, PACE.walkSeconds);
      pet.forcedSpeed = PACE.tiring;
      say(`${pet.data.name} is slowing down…`);
      if (yield* tapInTime('Cheer them on!', PACE.cheerWithin)) {
        cheered++;
        sound.coin();
        pet.delight = 1;
        emitParticles('heart', pet.headPos(), 3);
        say(pick(['That did it. Look at them go!', 'One more step. And another!', 'Tail up, legs strong!']));
      } else say('A little rest is fine too.');
    }
    yield* walk(PACE.brisk, PACE.walkSeconds);
    pet.forcedSpeed = 0;
    pet.mill = 0;
    const [x, z] = freeCell(TANK.x + 1.6, TANK.z + 0.5);
    pet.leap(x, 0, z);
    yield () => !pet.leapArc;
    pet.free = false;
    pet.shake2 = PAUSE.short;
    changeNeed(pet, 'clean', 5);
    yield seconds(1);
    return cheered;
  } finally {
    pet.mill = 0;
    pet.forcedSpeed = 0;
    putAway(tank);
  }
}

/* ---------- following a smell: blind pets ---------- */

const PADS = [
  [-2, 0.5],
  [0, -0.5],
  [2, 0.6],
];

function* followTheSmell(pet, canHear) {
  const pads = PADS.map(([x, z], i) => {
    const pad = scentPad(i);
    const [px, pz] = freeCell(x, z);
    pad.position.set(px, 0, pz);
    pad.scale.setScalar(1.6);
    scene.add(pad);
    return pad;
  });
  const answers = canHear ? ['“Yes! That way!”', '“Try again…”'] : ['Two taps: yes', 'One tap: try again'];
  let right = 0;
  try {
    frameActivity(pet, () => [0, 0.4, 0.2, 6, 4.8, 0.32, 0]);
    say('One pad hides a treat. You can see the sparkle. Help your pet find it!');
    for (let round = 0; round < ROUNDS; round++) {
      const target = pick(pads);
      const order = shuffled(pads);
      emitParticles('star', target.position.clone().setY(0.25), 5, { z: 0.12 });
      yield seconds(PAUSE.medium);
      for (const pad of order) {
        walkTo(pet, ...freeCell(pad.position.x, pad.position.z + 0.45), false, 'sniff');
        yield untilStill(pet);
        holdPose(pet, 'sniff', angleTo(pet, pad.position), null);
        emitParticles('star', target.position.clone().setY(0.25), 2, { z: 0.08 });
        const isYes =
          (yield* pickOne(`${pet.data.name} is sniffing this one. What do you tell them?`, answers)) === 0;
        const isRight = isYes === (pad === target);
        pet.hrT = clock.now + PAUSE.listening;
        if (isRight) right++;
        if (isYes) {
          holdPose(pet, 'eat');
          sound.crunch();
          pet.delight = isRight ? 1 : 0.4;
          say(isRight ? 'Found it, nose first!' : 'Nothing here, but the search was fun.');
          yield seconds(PAUSE.medium);
          break;
        }
        say(
          isRight ? 'Good call. The nose moves on.' : 'Oops, that was the one! They trust you and move on.',
        );
        yield seconds(PAUSE.short);
      }
    }
    pet.data.map ??= {};
    return Math.min(ROUNDS, Math.round(right / 2) + 1);
  } finally {
    pads.forEach(putAway);
  }
}

/* ---------- hand signals: deaf pets ---------- */

function* handSignals(pet) {
  let right = 0;
  frameActivity(pet, () => [pet.pos.x, 0.45, pet.pos.z, 2.8, 3.4, 0.2, 0]);
  const known = tricksFor(pet).filter(([key]) => HAND_SIGNS[key]);
  const signOf = (key) => HAND_SIGNS[key].replace(/^You /, '').replace(/:.*$/, '');
  for (const [key, name] of shuffled(known).slice(0, ROUNDS)) {
    holdPose(pet, 'sit', angleTowardCamera(pet), camera3d.position);
    const others = shuffled(known.filter(([other]) => other !== key)).slice(0, 2);
    const options = shuffled([key, ...others.map(([other]) => other)]);
    const choice = options[yield* pickOne(`Which sign means “${name.toLowerCase()}”?`, options.map(signOf))];
    if (choice === key) {
      right++;
      sound.coin();
      pet.delight = 1;
      pet.hop(HOP);
      emitParticles('star', pet.headPos(), 4);
      say(`${pet.data.name} got it at once. Clear as day!`);
    } else {
      pet.headTiltTimer = HEAD_TILT.seconds;
      pet.headTiltAngle = HEAD_TILT.angle;
      say(`Head tilt. For “${name.toLowerCase()}”, ${signOf(key).replace(/^/, 'you ')}.`);
    }
    yield seconds(2);
  }
  return right;
}

/* ---------- coming up on the good side: one eye ---------- */

function* goodSide(pet) {
  let right = 0;
  frameActivity(pet, () => [pet.pos.x, 0.4, pet.pos.z, 2.8, 3.4, 0.24, 0]);
  say(`${pet.data.name} sees with their left eye. Mind which way they are facing!`);
  yield seconds(PAUSE.long);
  for (let round = 0; round < ROUNDS; round++) {
    // facing you, their left is on your right; facing away, it is on your left
    const isFacingAway = round === 1 || (round === 2 && Math.random() < 0.5);
    holdPose(pet, 'sit', isFacingAway ? Math.PI : 0, null);
    yield seconds(1);
    const goodAnswer = isFacingAway ? 0 : 1;
    const answer = yield* pickOne('From which side do you come up and say hello?', [
      'From the left',
      'From the right',
    ]);
    if (answer === goodAnswer) {
      right++;
      pet.delight = 1;
      pet.slowBlink();
      emitParticles('heart', pet.headPos(), 3);
      say(`${pet.data.name} saw you coming, and leans right in.`);
    } else {
      pet.hop(HOP);
      say(`A little jump! That is the side ${pet.data.name} can’t see.`);
    }
    yield seconds(PAUSE.long);
  }
  return right;
}

function practiceFor(pet) {
  const needs = careOf(pet.data);
  if (needs.blind) return followTheSmell(pet, !needs.deaf);
  if (needs.deaf) return handSignals(pet);
  if (needs.one) return goodSide(pet);
  return waterWalking(pet);
}

function* practiceTogether(pet) {
  const { data } = pet;
  if (!PRACTICE_NAMES[data.cr]) return;
  try {
    setStatus(pet, 'practicing with you');
    const score = yield* practiceFor(pet);
    const before = data.practice ?? 0;
    if (score > 1) data.practice = Math.min(EVERYDAY.mostPractice, before + 1);
    const hasImproved = (data.practice ?? 0) > before;
    say(
      hasImproved
        ? `${data.name} is more sure of themselves now. Practice level ${data.practice} of ${EVERYDAY.mostPractice}.`
        : `Lovely work. ${data.name} enjoyed every minute with you.`,
    );
    if (hasImproved && data.practice === EVERYDAY.mostPractice)
      writeDiary(`${data.name} finished all the practice. Nothing slows them down now.`);
    earnCoins(REWARDS.practiceTogether.coins + score, 'practice', REWARDS.practiceTogether.cooldownSeconds);
    yield* celebrate(pet, CELEBRATION);
    saveGame();
  } finally {
    hideGameButtons();
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  ACTIVITIES.practice = practiceTogether;
}
