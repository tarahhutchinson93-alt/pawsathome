/**
 * More to do together
 */
import { copyTogether } from './copy-together.js';
import { danceTogether } from './dance-together.js';
import { followTogether } from './follow-together.js';
import { playHideAndSeek } from './play-hide-and-seek.js';
import { playTugOfWar } from './play-tug-of-war.js';
import { PAIR_MENU, PAIR_SCENES } from './together.js';

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Object.assign(PAIR_SCENES, {
    tug: playTugOfWar,
    hide: playHideAndSeek,
    dance: danceTogether,
    copy: copyTogether,
    follow: followTogether,
  });
  PAIR_MENU.push(
    ['tug', 'Tug of war'],
    ['hide', 'Hide and seek'],
    ['dance', 'Dance'],
    ['copy', 'Copycat'],
    ['follow', 'Follow the leader'],
  );
}
