/** The friends your pets have made. They are saved, and any of them can come over for a play date. */
import { FRIENDSHIP_STEP, FRIENDSHIP_WORDS } from '../config/cafe.js';
import { PLAY_DATES } from '../config/play-dates.js';
import { ownPets } from './travel.js';
import { BREEDS } from '../pets/breeds/base-breeds.js';
import { writeDiary } from '../pets/personality/nature.js';
import { bondKey } from '../pets/social/together.js';
import { saveGame, savedGame } from '../save/game-save.js';

const isValidFriend = (friend) => friend && friend.id && BREEDS[friend.breed];

export function friendList() {
  const saved = savedGame.friends;
  saved.list = Array.isArray(saved.list) ? saved.list.filter(isValidFriend) : [];
  return saved.list;
}

export const isFriend = (id) => friendList().some((friend) => friend.id === id);
export const hasRoomForFriends = () => friendList().length < PLAY_DATES.mostFriends;

export function addFriend({ id, breed, name, age }) {
  if (isFriend(id) || !hasRoomForFriends()) return false;
  friendList().push({ id, breed, name, age, visits: 0 });
  writeDiary(`${name} is a friend now, and can come over to play.`);
  saveGame();
  return true;
}

export function removeFriend(id) {
  savedGame.friends.list = friendList().filter((friend) => friend.id !== id);
  saveGame();
}

/** How close a friend is to whichever of your pets knows them best, in words. */
export function closestBond(friend) {
  const [best] = ownPets()
    .map((pet) => ({ pet, points: savedGame.bond[bondKey(pet, { data: friend })] || 0 }))
    .sort((a, b) => b.points - a.points);
  if (!best || best.points < 1) return 'Just met';
  const step = Math.min(FRIENDSHIP_WORDS.length - 1, Math.floor(best.points / FRIENDSHIP_STEP));
  const words = FRIENDSHIP_WORDS[step];
  return `${words[0].toUpperCase()}${words.slice(1)} with ${best.pet.data.name}`;
}
