/**
 * Play dates. Every few days a friend knocks, and you decide whether your pet feels like company.
 * A guest is an ordinary pet marked as a visitor, so everything pets do together works with them too.
 */
import { startActivity } from '../activities/home/base-activities.js';
import { sound } from '../audio/sound-effects.js';
import { NEIGHBORS, PLAY_DATES } from '../config/play-dates.js';
import { REWARDS } from '../config/rewards.js';
import { byId, pick, randomBetween, vec3 } from '../core/helpers.js';
import { chance } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { scene } from '../engine/renderer.js';
import { earnCoins } from '../game/coins.js';
import { changeNeed, pets, say } from '../game/session.js';
import { addFriend, friendList, isFriend } from './friends.js';
import { photograph } from './room-customizer.js';
import { currentPlaceKey, enterPlace, isTrip, leavePlace, ownPets, petsHere, visitPlace } from './travel.js';
import { tapPet } from '../input/tap-targets.js';
import { updateSelfDirected } from '../pets/behavior/natural-choices.js';
import { ensureNature, writeDiary } from '../pets/personality/nature.js';
import { Pet } from '../pets/pet.js';
import { bondKey, isPetFree, playPairScene } from '../pets/social/together.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { stopPetScript } from '../scripting/script-runner.js';
import { craftOrder } from '../state/craft-order.js';
import { playDate } from '../state/play-date.js';
import { props } from '../state/props.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';
import { social } from '../state/social.js';
import { taps } from '../state/taps.js';
import { openAdopt } from '../ui/adoption.js';
import { drawTray } from '../ui/toolbar.js';

const GONE = 'gone home';
const DOOR_WAY = { z: 1.72, y: 0.6 };
const GUEST_NEEDS = { food: 90, water: 90, clean: 85, joy: 75, energy: 95 };
const SAY_HELLO_AFTER = 6;
const SLEEPY_BELOW = 35;
const SHY_BELOW = 0.3;
const GUEST_FRIENDLINESS = 0.75;
const BARK_AFTER_MS = 500;
const KNOCK_TIMES = [0, 0.22, 0.44];
const PORTRAIT = { size: 184, top: 16 };

const isAtHome = () => !isTrip(currentPlaceKey());

export const canHaveCompany = () => isAtHome() && session.mode === 'play' && !playDate.guest;

const nextSurprise = () =>
  Date.now() + Math.round(randomBetween(PLAY_DATES.daysBetween.most, PLAY_DATES.daysBetween.fewest));

/** Whoever has waited longest, or a neighbor who has not introduced themselves yet. */
function whoKnocks() {
  const [longestAway] = [...friendList()].sort((a, b) => (a.seen || 0) - (b.seen || 0));
  return longestAway ?? { ...pick(NEIGHBORS), visits: 0 };
}

function moodAboutCompany(pet) {
  const { name, energy, per } = pet.data;
  if (energy < SLEEPY_BELOW) return `${name} is half asleep and might prefer a quiet day.`;
  if (per.social < SHY_BELOW) return `${name} is peeking out from behind you. A little unsure, but curious.`;
  return pet.model.cat
    ? `${name} is already by the door, tail straight up.`
    : `${name} is already at the door, wagging from the shoulders back.`;
}

function drawVisitor(friend) {
  const canvas = byId('knC');
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  context.fillStyle = '#f0d9b5';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#c98d58';
  context.fillRect(width / 2 - 88, 0, 176, height);
  context.save();
  context.beginPath();
  context.roundRect(width / 2 - 72, 16, 144, height, [72, 72, 0, 0]);
  context.clip();
  const picture = photograph({ ...friend, ...GUEST_NEEDS, wear: {}, tr: {} }).image;
  context.drawImage(picture, (width - PORTRAIT.size) / 2, PORTRAIT.top, PORTRAIT.size, PORTRAIT.size);
  context.restore();
}

function knock() {
  const doorway = vec3(roomState.halfWidth, DOOR_WAY.y, DOOR_WAY.z);
  KNOCK_TIMES.forEach((delay) => sound.tone(150, 90, 0.09, 'triangle', 0.3, delay));
  petsHere()
    .filter(isPetFree)
    .forEach((pet, i) => {
      pet.lookAt = doorway;
      pet.glanceTimer = 4;
      pet.tw = 0.3;
      if (pet.model.cat) return;
      pet.hop(0.12);
      if (!i) setTimeout(() => sound.voice(pet), BARK_AFTER_MS);
    });
}

/** Knocks, then asks whether your pet feels like company. */
export function askAboutPlayDate(friend) {
  const pet = session.selectedPet;
  playDate.asking = friend;
  knock();
  drawVisitor(friend);
  byId('knW').textContent = isFriend(friend.id)
    ? `${friend.name} is at the door and wants to know if ${pet.data.name} can come and play.`
    : `This is ${friend.name}, from down the road. They heard barking and mewing and would love to make friends.`;
  byId('knM').textContent = moodAboutCompany(pet);
  byId('knY').textContent = `Come in, ${friend.name}!`;
  byId('knock').hidden = false;
  byId('knY').focus();
}

function decline() {
  const friend = playDate.asking;
  playDate.asking = null;
  byId('knock').hidden = true;
  savedGame.friends.next = Date.now() + PLAY_DATES.tryAgainAfter;
  playDate.secondsAtHome = 0;
  sound.pop();
  say(`${friend.name} says no problem, another day!`);
  saveGame();
}

function accept() {
  const friend = playDate.asking;
  playDate.asking = null;
  byId('knock').hidden = true;
  addFriend(friend);
  welcome(friendList().find(({ id }) => id === friend.id) ?? friend);
}

/** Brings a friend in through the door. */
export function welcome(friend) {
  if (!canHaveCompany()) return;
  const data = { ...friend, ...GUEST_NEEDS, tr: {}, loc: currentPlaceKey() };
  data.wear = { neck: { id: 'bandana', c: friend.name.length % 3 } };
  ensureNature(data);
  data.per.social = Math.max(data.per.social, GUEST_FRIENDLINESS);
  const guest = new Pet(data);
  guest.isVisitor = true;
  scene.add(guest.root);
  pets.push(guest);
  enterPlace(guest);
  Object.assign(playDate, {
    guest,
    friend,
    secondsLeft: PLAY_DATES.stay,
    isLeaving: false,
    saidHello: false,
  });
  friend.seen = Date.now();
  savedGame.friends.next = nextSurprise();
  social.palIndex = Math.max(
    0,
    petsHere()
      .filter((pet) => pet !== session.selectedPet)
      .indexOf(guest),
  );
  sound.yay();
  say(`${friend.name} is here! Tap ${friend.name}, or open Together, to play.`);
  saveGame();
  drawTray();
}

function sayHello() {
  playDate.saidHello = true;
  const { guest } = playDate;
  const pet = session.selectedPet;
  if (pet && pet.loc === guest.loc && isPetFree(pet) && isPetFree(guest)) {
    playPairScene('hello', pet, guest, true);
  }
}

/** The visit is over: thanks all round, and off through the door. */
export function sayGoodbye() {
  const { guest, friend } = playDate;
  if (!guest || playDate.isLeaving) return;
  playDate.isLeaving = true;
  playDate.secondsLeft = PLAY_DATES.leaveWithin;
  friend.visits = (friend.visits || 0) + 1;
  const hosts = ownPets().filter((pet) => pet.loc === guest.loc);
  for (const host of hosts) {
    const key = bondKey(host, guest);
    savedGame.bond[key] = (savedGame.bond[key] || 0) + 1;
    changeNeed(host, 'joy', 8);
  }
  emitParticles('heart', guest.headPos(), 4);
  const leavesThankYou = chance(PLAY_DATES.thankYou.chance);
  earnCoins(
    REWARDS.playDate.coins + (leavesThankYou ? PLAY_DATES.thankYou.coins : 0),
    'playdate',
    REWARDS.playDate.cooldownSeconds,
  );
  say(
    leavesThankYou
      ? `${friend.name} had the best time and left a little thank-you by the door.`
      : `${friend.name} is heading home. See you soon!`,
  );
  writeDiary(`${friend.name} came over to play.`);
  saveGame();
  if (guest.loc !== currentPlaceKey()) return removeGuest();
  stopPetScript(guest);
  sound.voice(guest);
  leavePlace(guest, GONE);
}

function removeGuest() {
  const { guest } = playDate;
  if (!guest) return;
  const place = pets.indexOf(guest);
  if (place >= 0) {
    stopPetScript(guest);
    guest.remove();
    pets.splice(place, 1);
  }
  if (props.ball.by === guest) Object.assign(props.ball, { by: null, on: false });
  Object.assign(playDate, { guest: null, friend: null, isLeaving: false, secondsAtHome: 0 });
  drawTray();
}

function followVisit(dt) {
  const { guest } = playDate;
  // a save from elsewhere replaces every pet
  if (!pets.includes(guest) || guest.loc === GONE) return removeGuest();
  if (session.mode !== 'play') return;
  playDate.secondsLeft -= dt;
  if (!playDate.saidHello && playDate.secondsLeft < PLAY_DATES.stay - SAY_HELLO_AFTER) sayHello();
  if (playDate.secondsLeft > 0) return;
  if (playDate.isLeaving) removeGuest();
  else if (isPetFree(guest)) sayGoodbye();
}

const isBusyMoment = () =>
  session.openGame ||
  session.gameButtons ||
  session.isPartyOn ||
  session.isMovingBowls ||
  session.selectedPet.script ||
  !isPetFree(session.selectedPet) ||
  Boolean(document.querySelector('.dlg:not([hidden])')) ||
  !byId('gdn').hidden;

function waitForKnock(dt) {
  if (playDate.asking || session.mode !== 'play' || session.place !== 'room' || !session.selectedPet) return;
  if (savedGame.friends.off) return;
  playDate.secondsAtHome += dt;
  const { settleInSeconds } = PLAY_DATES;
  const isFirst = !savedGame.friends.next;
  if (playDate.secondsAtHome < (isFirst ? settleInSeconds.first : settleInSeconds.usual)) return;
  if (Date.now() < (savedGame.friends.next || 0) || isBusyMoment()) return;
  askAboutPlayDate(whoKnocks());
}

/** Extra choices when you tap someone else's pet. */
function addFriendChoices(other) {
  const { data } = other;
  if (other === playDate.guest) {
    taps.openSpot.a.push(
      [
        'Make a craft together',
        2,
        () => {
          craftOrder.helperId = data.id;
          startActivity('craft');
        },
      ],
      ['Say goodbye', 2, sayGoodbye],
    );
  } else if (!isFriend(data.id)) {
    taps.openSpot.a.push([
      'Invite to play dates',
      2,
      () => {
        sound.coin();
        say(
          addFriend(data)
            ? `${data.name} is a friend now, and might knock on your door one of these days!`
            : 'Your friend book is full. Make some space in Together, Friends.',
        );
      },
    ]);
  }
  drawTray();
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  byId('knY').onclick = accept;
  byId('knN').onclick = decline;
  updateSelfDirected.extend(
    (base) =>
      function (dt) {
        base(dt);
        if (playDate.guest) followVisit(dt);
        else waitForKnock(dt);
      },
  );
  tapPet.extend(
    (base) =>
      function (other) {
        const isHandled = base(other);
        if (isHandled && other.isVisitor && taps.openSpot) addFriendChoices(other);
        return isHandled;
      },
  );
  visitPlace.extend(
    (base) =>
      function (key) {
        const isMoving = playDate.guest && session.mode === 'play' && key !== currentPlaceKey();
        if (isMoving && isTrip(key)) removeGuest();
        else if (isMoving) playDate.guest.loc = key;
        return base(key);
      },
  );
  openAdopt.extend(
    (base) =>
      function (...options) {
        removeGuest();
        return base(...options);
      },
  );
}
