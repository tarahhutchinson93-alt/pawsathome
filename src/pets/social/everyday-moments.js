/** Little things pets do with each other without being asked. */
import { remark } from '../behavior/remark.js';
import { setStatus } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { showSignature } from '../personality/signature-moves.js';
import { sound } from '../../audio/sound-effects.js';
import { randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

const BESIDE = 0.75;
const BEGS = 3;
const LAPS = 3;
const LOOKS = 4;

const toward = (from, to) => Math.atan2(to.pos.x - from.pos.x, to.pos.z - from.pos.z);

/** Comes to stand or lie next to a friend, on whichever side is nearer. */
export function* joinFriend(pet, friend) {
  const side = pet.pos.x < friend.pos.x ? -1 : 1;
  const [x, z] = freeSpot(pet, friend.pos.x + side * BESIDE, friend.pos.z);
  walkTo(pet, x, z);
  yield untilStill(pet);
}

export function* checkOnFriend(pet, friend) {
  const [name, other] = [pet.data.name, friend.data.name];
  setStatus(pet, `looking after ${other}`);
  remark(pet, `${name} can tell ${other} is poorly, and is keeping them company.`);
  yield* joinFriend(pet, friend);
  holdPose(pet, 'snoop', toward(pet, friend));
  yield seconds(1.6);
  emitParticles('heart', friend.headPos(), 3);
  holdPose(pet, 'lie', toward(pet, friend));
  holdPose(friend, 'lie', toward(friend, pet));
  yield seconds(7);
}

export function* squeezeIn(pet, favorite) {
  const name = pet.data.name;
  setStatus(pet, 'wanting a turn');
  remark(pet, `${name} saw ${favorite.data.name} getting a fuss and wants one too.`);
  yield* joinFriend(pet, favorite);
  for (let i = 0; i < BEGS; i++) {
    holdPose(pet, i % 2 ? 'sit' : 'shake', 0);
    sound.voice(pet);
    emitParticles('q', pet.headPos(), 1);
    yield seconds(1.3);
  }
}

export function* zoomTogether(pet, friend) {
  remark(pet, `Zoomies are catching: ${pet.data.name} set ${friend.data.name} off.`);
  setStatus(pet, 'having the zoomies');
  setStatus(friend, 'having the zoomies');
  const b = walkableBounds();
  for (let lap = 0; lap < LAPS; lap++) {
    const [x, z] = freeSpot(pet, randomBetween(b.x1 - 1, b.x0 + 1), randomBetween(b.z1, b.z0));
    walkTo(pet, x, z, true);
    yield seconds(0.45);
    walkTo(friend, x, z, true);
    yield untilStill(pet);
  }
  for (const one of [pet, friend]) {
    holdPose(one, 'bow', toward(one, one === pet ? friend : pet));
    one.open(0.5);
  }
  yield seconds(1.5);
}

export function* yawnAround(pet, friend) {
  for (const one of [pet, friend]) {
    holdPose(one, 'sit', toward(one, one === pet ? friend : pet));
  }
  pet.yawn();
  yield seconds(1.8);
  friend.yawn();
  remark(pet, `${pet.data.name} yawned, and then so did ${friend.data.name}.`);
  yield seconds(2.2);
  holdPose(friend, 'lie');
  holdPose(pet, 'lie');
  yield seconds(4);
}

/** One does their party piece, and the friend has a go at it. */
export function* copyFriend(pet, friend, move) {
  yield* joinFriend(friend, pet);
  holdPose(friend, 'sit', toward(friend, pet));
  yield* showSignature(pet, move);
  remark(friend, `${friend.data.name} is having a go at ${pet.data.name}’s trick.`);
  holdPose(pet, 'sit', toward(pet, friend));
  yield* showSignature(friend, move);
}

export function* watchTogether(pet, friend, spot) {
  setStatus(pet, 'people watching');
  setStatus(friend, 'people watching');
  yield* joinFriend(friend, pet);
  remark(pet, `${pet.data.name} and ${friend.data.name} are keeping watch together.`);
  for (let i = 0; i < LOOKS; i++) {
    const look = i % 2 ? spot : null;
    holdPose(pet, 'sit', look ? Math.atan2(look.x - pet.pos.x, look.z - pet.pos.z) : 0, look);
    holdPose(friend, 'sit', look ? Math.atan2(look.x - friend.pos.x, look.z - friend.pos.z) : 0, look);
    yield seconds(2);
  }
}
