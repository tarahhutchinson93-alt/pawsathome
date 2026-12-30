/** The friend book: who your pets know, who to invite, and making up somebody new. */
import { sound } from '../audio/sound-effects.js';
import { PLAY_DATES } from '../config/play-dates.js';
import { byId } from '../core/helpers.js';
import { say } from '../game/session.js';
import {
  addFriend,
  closestBond,
  friendList,
  hasRoomForFriends,
  isFriend,
  removeFriend,
} from '../house/friends.js';
import { canHaveCompany, sayGoodbye, welcome } from '../house/play-dates.js';
import { petsHere } from '../house/travel.js';
import { BREEDS } from '../pets/breeds/base-breeds.js';
import { fillBreedSelect } from '../pets/breeds/more-breeds.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { playDate } from '../state/play-date.js';
import { createElement } from './hud.js';
import { ICONS, svgIcon } from './icons.js';

const close = () => (byId('friends').hidden = true);

function row(friend, ...buttons) {
  const item = createElement('li');
  const words = createElement('div');
  words.append(
    createElement('strong', friend.name),
    createElement('span', `${BREEDS[friend.breed].n}. ${friend.note}`),
  );
  item.append(words, ...buttons);
  return item;
}

function friendRow(friend) {
  const isHere = playDate.friend === friend;
  const visits = friend.visits
    ? `, been over ${friend.visits === 1 ? 'once' : `${friend.visits} times`}`
    : '';
  const main = createElement('button', isHere ? 'Say goodbye' : 'Invite', () => {
    close();
    if (isHere) sayGoodbye();
    else welcome(friend);
  });
  main.disabled = !isHere && !canHaveCompany();
  const remove = createElement('button', '×', () => {
    removeFriend(friend.id);
    sound.pop();
    drawFriendBook();
  });
  remove.className = 'quiet';
  remove.disabled = isHere;
  remove.setAttribute('aria-label', `Take ${friend.name} out of the friend book`);
  return row({ ...friend, note: `${closestBond(friend)}${visits}` }, main, remove);
}

function strangersHere() {
  return petsHere()
    .filter((pet) => pet.isVisitor && !isFriend(pet.data.id))
    .map(({ data }) =>
      row(
        { ...data, note: 'Here with you now' },
        createElement('button', 'Make friends', () => {
          addFriend(data);
          sound.coin();
          drawFriendBook();
        }),
      ),
    );
}

function statusLine() {
  if (playDate.guest) return `${playDate.friend.name} is over for a play date.`;
  if (!hasRoomForFriends()) return `Your friend book is full: ${PLAY_DATES.mostFriends} friends.`;
  return canHaveCompany()
    ? 'Invite someone over whenever you like. Every few days, somebody may knock by surprise.'
    : 'You’re out and about. Friends can come over once you’re home.';
}

function drawFriendBook() {
  const strangers = strangersHere();
  const friends = friendList();
  const nobody = createElement('li');
  nobody.append(
    createElement('div', 'Nobody yet. Tap a pet at the dog park or the café, or make up a friend below.'),
  );
  byId('frN').textContent = statusLine();
  const knocks = createElement('button', `Surprise visits: ${savedGame.friends.off ? 'off' : 'on'}`, () => {
    savedGame.friends.off = savedGame.friends.off ? 0 : 1;
    sound.pop();
    saveGame();
    drawFriendBook();
  });
  knocks.className = 'wideB quiet';
  byId('frH').replaceChildren(knocks);
  byId('frL').replaceChildren(...strangers, ...(friends.length ? friends.map(friendRow) : [nobody]));
  byId('frA').disabled = !hasRoomForFriends();
}

export function openFriendBook() {
  sound.pop();
  drawFriendBook();
  byId('friends').hidden = false;
}

function makeUpFriend() {
  const name = byId('frI')
    .value.replace(/[^\p{L}\p{N} '’-]/gu, '')
    .trim();
  if (!name) {
    byId('frN').textContent = 'What are they called? Type a name first.';
    byId('frI').focus();
    return;
  }
  addFriend({ id: `m${Date.now().toString(36)}`, breed: byId('frB').value, name, age: 24 });
  byId('frI').value = '';
  sound.yay();
  say(`${name} would love to come over some time.`);
  drawFriendBook();
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  fillBreedSelect(byId('frB'));
  byId('frX').innerHTML = svgIcon(ICONS.x);
  byId('frX').onclick = close;
  byId('frA').onclick = makeUpFriend;
  byId('friends').onclick = (event) => {
    if (event.target === byId('friends')) close();
  };
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
}
