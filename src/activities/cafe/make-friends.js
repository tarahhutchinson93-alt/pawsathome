/** Meeting the regulars: read them right and they warm to you, then share a milkshake. */
import { besideTheView, celebrate, walkAllTheWay } from '../activity-kit.js';
import { borrowGuest, clearAway, freeGuests, growFriendship, ringBell, serve } from './cafe-kit.js';
import { pickOne } from '../outings/countryside-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { CAFE_MENU, CAFE_REGULARS, FRIENDSHIP_STEP, FRIENDSHIP_WORDS, GREETINGS } from '../../config/cafe.js';
import { REWARDS } from '../../config/rewards.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { petsHere } from '../../house/travel.js';
import { frameActivity } from '../../input/overview.js';
import { FRIEND_WALL, TABLES } from '../../outings/cafe/furnishings.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { playBowTo, releaseCrew } from '../../pets/social/park-regulars.js';
import { midpoint, noseReach } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

const SIPS = 8;
const HALFWAY = SIPS / 2;
const NAMES_TO_MENTION = 4;
const POINTS = { right: 2, wrong: 0.6, milkshake: 1.6 };
const MILKSHAKE = CAFE_MENU.find((item) => item.key === 'berryshake');

const regularFor = (guest) => CAFE_REGULARS.find((regular) => regular.id === guest.data.id);

function* nobodyHere() {
  say('It is quiet in here today. Somebody will drop in soon.');
  yield seconds(2);
}

/** What each greeting looks like when the guest likes it. */
const REPLIES = {
  *space(pet, guest) {
    holdPose(pet, pet.model.cat ? 'loaf' : 'lie', angleTo(pet, guest.pos) + 1, null);
    yield seconds(1.6);
    pet.slowBlink();
    yield seconds(0.8);
    guest.slowBlink();
    guest.nudge(guest.pos.x + (pet.pos.x - guest.pos.x) * 0.3, guest.pos.z, 0.8);
    holdPose(guest, 'sniff', angleTo(guest, pet.pos), pet.headPos());
    yield seconds(1.2);
    return `${guest.data.name} came over when nobody was looking. That is how you do it.`;
  },
  *snack(pet, guest) {
    holdPose(pet, 'sit', angleTo(pet, guest.pos), guest.headPos());
    guest.tw = 0.3;
    holdPose(guest, 'beg', angleTo(guest, pet.pos), pet.headPos());
    yield seconds(1.1);
    holdPose(guest, 'gnaw', angleTo(guest, pet.pos));
    for (let bite = 0; bite < 3; bite++) {
      sound.crunch();
      yield seconds(0.35);
    }
    changeNeed(pet, 'food', 2);
    return `${guest.data.name} ate ${pet.data.name}’s half as well, and is now devoted to ${pet.data.name}.`;
  },
  *play(pet, guest) {
    playBowTo(pet, guest);
    yield seconds(0.8);
    playBowTo(guest, pet);
    yield seconds(0.8);
    for (const other of [pet, guest]) other.hop(0.22);
    yield seconds(0.6);
    if (!guest.model.cat) guest.spinT = 1;
    pet.hop(0.2);
    yield seconds(0.9);
    return `${guest.data.name} has not had this much fun since the last time somebody dropped a sausage.`;
  },
};

export function* makeNewFriend(pet) {
  const guest = freeGuests(pet)[0];
  if (!guest) return yield* nobodyHere();
  const regular = regularFor(guest);
  const borrowed = borrowGuest(guest);
  try {
    frameActivity(pet, () => [
      (pet.pos.x + guest.pos.x) / 2,
      0.45,
      (pet.pos.z + guest.pos.z) / 2 - 0.2,
      Math.abs(pet.pos.x - guest.pos.x) + 1.9,
      3.9,
      0.26,
      0,
    ]);
    setStatus(pet, `meeting ${guest.data.name}`);
    const meetX = guest.pos.x > 4.5 ? guest.pos.x - 1.5 : guest.pos.x + 1.5;
    holdPose(guest, 'sit', null, pet.headPos());
    yield* walkAllTheWay(pet, meetX, Math.max(0.3, guest.pos.z));
    holdPose(pet, 'sit', angleTo(pet, guest.pos), guest.headPos());
    holdPose(guest, regular.likes === 'space' ? 'loaf' : 'sit', angleTo(guest, pet.pos), pet.headPos());
    const labels = GREETINGS.map((greeting) => greeting.label);
    const choice = GREETINGS[yield* pickOne(`This is ${guest.data.name}, who ${regular.about}.`, labels)];
    const isRight = choice.key === regular.likes;
    let ending;
    if (isRight) {
      ending = yield* REPLIES[choice.key](pet, guest);
      sound.coin();
      emitParticles('heart', midpoint(pet, guest), 5);
      guest.delight = pet.delight = 0.8;
    } else {
      holdPose(guest, regular.likes === 'space' ? 'crouch' : 'sit', guest.yaw + 0.8, null);
      guest.headTiltTimer = 1.2;
      guest.headTiltAngle = 0.35;
      yield seconds(1.4);
      const hint = GREETINGS.find((greeting) => greeting.key === regular.likes).label.toLowerCase();
      ending = `${guest.data.name} was not sure about that. Next time, try: ${hint}.`;
    }
    const step = growFriendship(pet, guest, isRight ? POINTS.right : POINTS.wrong);
    say(ending);
    yield seconds(3);
    if (step) say(`${pet.data.name} and ${guest.data.name} are now: ${step}!`);
    earnCoins(isRight ? REWARDS.cafeFriend.coins : 1, 'cfriend', REWARDS.cafeFriend.cooldownSeconds);
    yield* celebrate(pet, isRight ? 14 : 5);
    saveGame();
  } finally {
    releaseCrew([borrowed]);
  }
}

/** Two straws, one glass, noses nearly touching. */
export function* shareMilkshake(pet) {
  const guest = freeGuests(pet).at(-1) ?? petsHere().find((other) => other !== pet);
  if (!guest) return yield* nobodyHere();
  const borrowed = borrowGuest(guest);
  const table = TABLES[Math.abs(pet.pos.x - TABLES[0].x) < Math.abs(pet.pos.x - TABLES[1].x) ? 0 : 1];
  const spot = { x: table.x, z: table.z + 1.15 };
  let glass = null;
  try {
    frameActivity(pet, () => [spot.x, 0.4, spot.z, 3, 3.6, 0.2, 0]);
    for (const other of [pet, guest]) setStatus(other, 'sharing a milkshake');
    const reach = (other) => noseReach(other) * 0.95 + 0.09;
    walkTo(guest, ...freeCell(spot.x + reach(guest), spot.z), true);
    yield* walkAllTheWay(pet, spot.x - reach(pet), spot.z);
    yield untilStill(guest);
    ringBell();
    glass = serve(MILKSHAKE, spot.x, spot.z, 0);
    pet.nudge(spot.x - reach(pet), spot.z, 0.3);
    guest.nudge(spot.x + reach(guest), spot.z, 0.3);
    say(`One ${MILKSHAKE.name.toLowerCase()}, two very keen customers.`);
    yield seconds(1);
    for (let sip = 0; sip < SIPS; sip++) {
      for (const other of [pet, guest]) holdPose(other, 'eat', angleTo(other, glass.position), null);
      sound.tone(500 + (sip % 2) * 120, 760, 0.06, 'sine', 0.07);
      glass.scale.y = 1 - sip * 0.06;
      if (sip === HALFWAY) emitParticles('heart', midpoint(pet, guest, 0.6), 3);
      yield seconds(0.42);
    }
    for (const other of [pet, guest]) {
      holdPose(other, 'sit', angleTo(other, glass.position), null);
      other.look = (other === pet ? guest : pet).headPos();
      changeNeed(other, 'water', MILKSHAKE.water / 2);
      changeNeed(other, 'joy', 8);
      other.delight = 0.7;
    }
    emitParticles('heart', midpoint(pet, guest), 4);
    const step = growFriendship(pet, guest, POINTS.milkshake);
    say(
      step
        ? `${pet.data.name} and ${guest.data.name} are now: ${step}!`
        : `Both of them are wearing it. ${guest.data.name} says same time tomorrow?`,
    );
    yield seconds(2.6);
    yield* celebrate(pet, 6);
    saveGame();
  } finally {
    if (glass) clearAway(glass);
    releaseCrew([borrowed]);
  }
}

export function* visitFriendWall(pet) {
  frameActivity(pet, () => [FRIEND_WALL.x + 0.4, 1.3, FRIEND_WALL.z, 3, 4.2, 0.06, 0]);
  setStatus(pet, 'looking at old photos');
  yield* walkAllTheWay(pet, FRIEND_WALL.x + 0.7 + besideTheView(pet), -2.4);
  holdPose(pet, 'sit', Math.PI, null);
  const known = CAFE_REGULARS.map((regular) => ({
    name: regular.name,
    points: savedGame.bond[[pet.data.id, regular.id].sort().join('+')] || 0,
  }))
    .filter(({ points }) => points >= 1)
    .sort((a, b) => b.points - a.points);
  const describe = ({ name, points }) =>
    `${name} (${FRIENDSHIP_WORDS[Math.min(FRIENDSHIP_WORDS.length - 1, Math.floor(points / FRIENDSHIP_STEP))]})`;
  say(
    known.length
      ? `${pet.data.name} knows ${known.slice(0, NAMES_TO_MENTION).map(describe).join(', ')}.`
      : `No photos of ${pet.data.name} yet. Say hello to somebody!`,
  );
  yield seconds(6);
}
