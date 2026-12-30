/** Registers what there is to do at the café. */
import { decoratePupcake, sayHelloToBarista } from './at-the-counter.js';
import { helpBehindCounter, milkFoamArt } from './behind-the-counter.js';
import { storyTime, toastBiscuits, tuckIn } from './by-the-fire.js';
import { makeNewFriend, shareMilkshake, visitFriendWall } from './make-friends.js';
import { orderSomething } from './order-something.js';
import {
  cakesForTheTable,
  climbCatShelves,
  diveInBallPit,
  jukeboxDance,
  napInCushions,
} from './terrace-fun.js';
import { ACTIVITIES } from '../home/base-activities.js';

export function setup() {
  Object.assign(ACTIVITIES, {
    chello: sayHelloToBarista,
    cstory: storyTime,
    ctoast: toastBiscuits,
    cdecor: decoratePupcake,
    ctuck: tuckIn,
    corder: orderSomething,
    cfriend: makeNewFriend,
    cshake: shareMilkshake,
    cshift: helpBehindCounter,
    cparty: cakesForTheTable,
    cdance: jukeboxDance,
    cfoam: milkFoamArt,
    cballs: diveInBallPit,
    cshelf: climbCatShelves,
    cnap: napInCushions,
    cwall: visitFriendWall,
  });
}
