/**
 * What special needs mean from day to day: tiring sooner, slipping on smooth floors, bumping into
 * things, being surprised. The right gear and some practice make each of them easier.
 */
import { CARE_GEAR, EVERYDAY } from '../../config/care-gear.js';
import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { HALF_PI, chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { group, roundedBox } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { say } from '../../game/session.js';
import { blocked, freeCell } from '../../house/pathfinding.js';
import { currentPlaceKey } from '../../house/travel.js';
import { holdPose, playScript, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';
import { climbOn, setStatus } from '../behavior/furniture-use.js';
import { nearbyPets } from '../movement/personal-space.js';
import { isPetFree } from '../social/together.js';
import { difficulty, hasGear } from './care-gear.js';
import { NO_SPECIAL_NEEDS, careOf } from './special-needs.js';

const WALKING_SPEED = 0.2;
const HARNESS_HELP = 0.5;
const PANT = 0.3;
const RESTED = 0.3;
const EFFORT = { standing: 0.5, perSpeed: 0.6 };
const HINT_EVERY = 28;
const SLIP = { seconds: 0.7, above: 0.6, sway: 0.24, wiggles: 15, pace: 0.35 };
const BUMP = { seconds: 0.9, ahead: 0.42, friendWithin: 0.5, every: 6 };
const STARTLE = {
  within: 0.95,
  every: 14,
  behind: 2.1,
  friendSpeed: 0.3,
  eagerness: 4,
  looksFor: 2,
  hop: 0.06,
};
const KNOWN_ROOM = { share: 0.5, stillBumps: 0.35 };
/** Outings with paving instead of grass, sand or snow. */
const PAVED = ['bistro', 'salon', 'vet'];

const isOutdoors = () => session.place === 'yard';
const isSoftGround = () => isOutdoors() && !PAVED.includes(session.outingKey);

/** A word about what would help, but not all the time. */
function hint(pet, text, gear) {
  if (pet !== session.selectedPet || pet.loc !== currentPlaceKey() || pet.hintAgainAt > clock.now) return;
  pet.hintAgainAt = clock.now + HINT_EVERY;
  const help = gear && !hasGear(pet.data, gear) ? ` ${CARE_GEAR[gear].name} would help.` : '';
  say(text.replaceAll('{n}', pet.data.name) + help);
}

/** Has this pet sniffed out enough of the room to know its way around? */
export function knowsTheRoom(pet) {
  if (hasGear(pet.data, 'scent')) return true;
  if (isOutdoors()) return false;
  const things = roomState.items.filter((item) => !item.F.flat);
  const known = things.filter((item) => pet.data.map?.[session.roomKey + item.k]).length;
  return known >= things.length * KNOWN_ROOM.share;
}

function* catchBreath(pet) {
  setStatus(pet, 'taking a breather');
  // lying down is also when the cart comes off
  holdPose(pet, 'lie', null, null);
  const { shortest, longest } = EVERYDAY.breather;
  for (let time = randomBetween(longest, shortest); time > 0; time -= 1) {
    if (!pet.model.cat) pet.open(PANT);
    yield seconds(1);
  }
}

const TIRED_TEXT = {
  three: '{n} needs a breather. Three legs do the work of four.',
  threef: '{n} needs a breather. One front leg carries a lot.',
  wheels: '{n} needs a break from the cart. Shoulders get tired!',
  wobbly: '{n} needs a breather. Balancing is hard work.',
};

function updateTiredness(pet, isWalking, dt) {
  const rate = EVERYDAY.tiring[pet.data.cr];
  if (!rate) return;
  const isWorking = isWalking || pet.forcedSpeed > 0;
  const help = hasGear(pet.data, 'harness') ? HARNESS_HELP : 1;
  const rest = hasGear(pet.data, 'dragbag') ? 2 : 1;
  const change = isWorking
    ? rate * (EFFORT.standing + pet.v * EFFORT.perSpeed) * help * difficulty(pet.data)
    : -EVERYDAY.recovery * rest;
  pet.weariness = Math.min(1, Math.max(0, (pet.weariness ?? 0) + change * dt));
  if (pet.weariness < RESTED) pet.isWornOut = false;
  if (pet.weariness < 1 || pet.isWornOut) return;
  pet.isWornOut = true;
  hint(pet, TIRED_TEXT[pet.data.cr], 'harness');
  if (isPetFree(pet)) playScript([pet], catchBreath(pet)).key = 'solo';
}

/** Smooth floors are hard on three legs or shaky ones, unless there are socks. */
export function canSlip(pet) {
  const needs = careOf(pet.data);
  return Boolean((needs.gone || needs.wob) && !isOutdoors() && !hasGear(pet.data, 'socks'));
}

function updateSlipping(pet, isWalking, dt) {
  pet.slipTime = Math.max(0, (pet.slipTime ?? 0) - dt);
  pet.slipSway =
    pet.slipTime > 0 ? Math.sin(pet.slipTime * SLIP.wiggles) * SLIP.sway * (pet.slipTime / SLIP.seconds) : 0;
  if (!canSlip(pet) || !isWalking || pet.v < SLIP.above || pet.slipTime > 0) return;
  if (!chance(EVERYDAY.slipChance * difficulty(pet.data) * dt)) return;
  pet.slipTime = SLIP.seconds;
  if (pet.loc === currentPlaceKey()) sound.tone(420, 240, 0.14, 'triangle', 0.05);
  hint(pet, 'Whoops! {n} slid on the smooth floor.', 'socks');
}

function whatIsAhead(pet) {
  const x = pet.pos.x + Math.sin(pet.yaw) * BUMP.ahead;
  const z = pet.pos.z + Math.cos(pet.yaw) * BUMP.ahead;
  if (blocked(x, z)) return 'furniture';
  return nearbyPets(pet).find((other) => Math.hypot(other.pos.x - x, other.pos.z - z) < BUMP.friendWithin);
}

function updateBumping(pet, needs, isWalking, dt) {
  pet.bumpTime = Math.max(0, (pet.bumpTime ?? 0) - dt);
  if (!needs.blind || !isWalking || hasGear(pet.data, 'halo') || pet.bumpAgainAt > clock.now) return;
  const familiar = knowsTheRoom(pet) ? KNOWN_ROOM.stillBumps : 1;
  if (!chance(EVERYDAY.bumpChance * familiar * difficulty(pet.data) * dt)) return;
  const ahead = whatIsAhead(pet);
  if (!ahead) return;
  pet.bumpAgainAt = clock.now + BUMP.every;
  pet.bumpTime = BUMP.seconds;
  pet.v = 0;
  if (pet.loc === currentPlaceKey()) sound.tone(190, 120, 0.07, 'triangle', 0.08);
  emitParticles('q', pet.headPos(), 1);
  hint(
    pet,
    ahead === 'furniture'
      ? 'Bonk. {n} stops, sniffs, and works out the way around.'
      : `Oh! {n} walked right into ${ahead.data.name}. Both say sorry with a sniff.`,
    'halo',
  );
}

/** Someone turning up where they can't be seen or heard is a surprise. */
function updateSurprises(pet, needs, dt) {
  if (hasGear(pet.data, 'tag') || pet.surpriseAgainAt > clock.now || !isPetFree(pet)) return;
  if (!needs.one && !needs.deaf && !needs.blind) return;
  const other = nearbyPets(pet).find(({ pos, v }) => {
    const dx = pos.x - pet.pos.x;
    const dz = pos.z - pet.pos.z;
    if (v < STARTLE.friendSpeed || Math.hypot(dx, dz) > STARTLE.within) return false;
    const toTheLeft = dx * Math.cos(pet.yaw) - dz * Math.sin(pet.yaw);
    const inFront = dx * Math.sin(pet.yaw) + dz * Math.cos(pet.yaw);
    if (needs.one) return toTheLeft < 0;
    return Math.abs(Math.atan2(toTheLeft, inFront)) > STARTLE.behind;
  });
  if (!other || !chance(EVERYDAY.startleChance * difficulty(pet.data) * dt * STARTLE.eagerness)) return;
  pet.surpriseAgainAt = clock.now + STARTLE.every;
  pet.hop(STARTLE.hop);
  pet.look = pet.lookAt = other.headPos();
  pet.glanceTimer = STARTLE.looksFor;
  pet.hrT = clock.now + STARTLE.looksFor;
  pet.wantYaw = Math.atan2(other.pos.x - pet.pos.x, other.pos.z - pet.pos.z);
  hint(
    pet,
    needs.one
      ? `Oh! ${other.data.name} came up on the side {n} can’t see.`
      : `Oh! {n} didn’t know ${other.data.name} was there.`,
    'tag',
  );
}

function currentPace(pet, needs) {
  if (pet.bumpTime > 0) return 0;
  let pace = 1;
  if (pet.slipTime > 0) pace *= SLIP.pace;
  if (pet.isWornOut) pace *= EVERYDAY.wornOutPace;
  if (needs.blind) {
    if (hasGear(pet.data, 'halo')) pace *= EVERYDAY.haloPace;
    else if (!knowsTheRoom(pet)) pace *= EVERYDAY.newPlacePace;
  }
  if (needs.wheels && isSoftGround() && !hasGear(pet.data, 'tires')) {
    pace *= EVERYDAY.softGroundPace;
    if (pet.v > WALKING_SPEED)
      hint(pet, 'The little wheels sink in here, so {n} has to push harder.', 'tires');
  }
  return pace;
}

/** Every frame, for every pet in view. */
export function liveWithIt(pet, dt) {
  const needs = careOf(pet.data);
  if (needs === NO_SPECIAL_NEEDS) {
    pet.carePace = 1;
    return;
  }
  const isWalking = pet.activity === 'walk' && pet.v > WALKING_SPEED && !pet.ride && !pet.leapArc;
  updateTiredness(pet, isWalking, dt);
  updateSlipping(pet, isWalking, dt);
  updateBumping(pet, needs, isWalking, dt);
  updateSurprises(pet, needs, dt);
  pet.carePace = currentPace(pet, needs);
}

/* ---------- getting up onto things ---------- */

const RAMP = {
  width: 0.46,
  thickness: 0.05,
  treads: 5,
  overlap: 0.04,
  tooLong: 1.6,
  tooShort: 0.6,
  sunk: 0.7,
  notNeededBelow: 0.12,
  runPerHeight: 2.1,
  shortest: 0.55,
  longest: 1.15,
  pace: 0.55,
  tipping: 6,
};

function rampModel(length) {
  const ramp = group(
    roundedBox(RAMP.width, RAMP.thickness, length, 0.02, wood('#c98d58')),
    roundedBox(RAMP.width * 0.84, 0.014, length * 0.96, 0.006, fabric('#8fb7a8'), 0, RAMP.thickness / 2, 0),
  );
  for (let i = 0; i < RAMP.treads; i++)
    ramp.add(
      roundedBox(
        RAMP.width * 0.84,
        0.018,
        0.03,
        0.006,
        fabric('#5f8a86'),
        0,
        RAMP.thickness / 2 + 0.008,
        ((i + 0.5) / RAMP.treads - 0.5) * length,
      ),
    );
  return ramp;
}

/** Walks from one point to another at any height, legs moving, tipped to match the slope. */
function* walkAlong(pet, from, to, slope) {
  pet.mill = 1;
  pet.forcedSpeed = RAMP.pace;
  const duration = from.distanceTo(to) / RAMP.pace;
  for (let time = 0; time < duration; time += clock.frameSeconds) {
    pet.slope += (slope - pet.slope) * Math.min(1, clock.frameSeconds * RAMP.tipping);
    pet.pos.lerpVectors(from, to, time / duration);
    yield seconds(0);
  }
  pet.pos.copy(to);
}

/** Up a little ramp on its own feet, or wheels, instead of jumping. */
function* walkUpRamp(pet, item, sideX, sideZ, height) {
  const run = Math.min(RAMP.longest, Math.max(RAMP.shortest, height * RAMP.runPerHeight));
  const onItem = (x, z, y) => {
    const point = item.o.localToWorld(vec3(x, 0, z));
    point.y = y;
    return point;
  };
  const edge = item.F.d / 2;
  const start = freeCell(
    ...onItem(sideX, edge + run, 0)
      .toArray()
      .filter((_, axis) => axis !== 1),
  );
  walkTo(pet, start[0], start[1]);
  yield untilStill(pet);
  const from = vec3(pet.pos.x, 0, pet.pos.z);
  const lip = onItem(sideX, edge - RAMP.overlap, height);
  const along = Math.hypot(lip.x - from.x, lip.z - from.z);
  if (along > RAMP.longest * RAMP.tooLong || along < RAMP.shortest * RAMP.tooShort) return false;
  const heading = Math.atan2(lip.x - from.x, lip.z - from.z);
  const slope = -Math.atan2(height, along);
  const ramp = rampModel(Math.hypot(along, height));
  ramp.position.copy(from).lerp(lip, 0.5);
  ramp.position.y -= RAMP.thickness * RAMP.sunk;
  ramp.rotation.set(slope, heading, 0, 'YXZ');
  scene.add(ramp);
  sound.tone(240, 200, 0.08, 'triangle', 0.08);
  try {
    holdPose(pet, 'stand', heading, null);
    yield seconds(0.6);
    pet.off0 = start;
    pet.free = true;
    pet.slope = 0;
    pet.isOnRamp = true;
    yield* walkAlong(pet, from, lip, slope);
    yield* walkAlong(pet, lip, onItem(sideX, sideZ, height), 0);
  } finally {
    pet.isOnRamp = false;
    pet.mill = 0;
    pet.forcedSpeed = 0;
    pet.slope = 0;
    scene.remove(ramp);
    ramp.traverse((o) => o.geometry?.dispose());
  }
  return true;
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  climbOn.extend(
    (base) =>
      function* (pet, item, sideX, sideZ, height) {
        const needs = careOf(pet.data);
        const needsHelp = (needs.gone || needs.wob || needs.wheels) && height > RAMP.notNeededBelow;
        if (needsHelp && hasGear(pet.data, 'ramp')) {
          if (yield* walkUpRamp(pet, item, sideX, sideZ, height)) return;
        }
        yield* base(pet, item, sideX, sideZ, height);
        if (needsHelp)
          hint(
            pet,
            needs.wheels
              ? 'You lift {n} up. The cart waits on the floor.'
              : 'You give {n} a careful boost up.',
            'ramp',
          );
      },
  );
}

/** Which way a pet with one eye turns its head, to put the good eye in the middle. */
export const GOOD_EYE_TURN = -HALF_PI * 0.12;
