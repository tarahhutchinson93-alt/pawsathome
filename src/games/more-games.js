/** Puts the newer games on the list. A game is a row here plus a function that starts a level. */
import { ARCADE_GAMES, GAMES } from './arcade.js';
import { BRAIN_TEASERS, CHALLENGE_PLACE, CHALLENGE_SIGN_SPOTS, TRIP_CHALLENGES } from './brain-teasers.js';
import { burrowPop } from './burrow-pop.js';
import { busyCafe } from './busy-cafe.js';
import { hayBales } from './hay-bales.js';
import { hurdleRun } from './hurdle-run.js';
import { keepersRound } from './keepers-round.js';
import { tangledLeads } from './tangled-leads.js';
import { trailCairn } from './trail-cairn.js';
import { treatJars } from './treat-jars.js';
import { treatSwap } from './treat-swap.js';
import { treatTower } from './treat-tower.js';

const NEW_CHALLENGES = [
  ['round', 'zoo', 'Keeper’s round', 'One walk past every enclosure, each tile once.', [-1.9, -2.6]],
  ['orders', 'bistro', 'Busy café', 'Remember three orders and serve them right.', [-3.4, 1.2]],
  ['bales', 'farm', 'Hay bales', 'Push every bale onto its spot.', [-1.4, -2.4]],
  ['cairn', 'hike', 'Trail cairn', 'Move the stone tower, never big on small.', [-1.2, -2.2]],
];

/** Runs once at start-up, after the brain teasers. */
export function setup() {
  ARCADE_GAMES.unshift(
    ['hurdles', 'Hurdle run', 'Your pet runs. You say when to jump.'],
    ['burrows', 'Peekaboo burrows', 'Greet the gophers, not the hedgehog.'],
    ['tower', 'Treat tower', 'Stack the biscuits as straight as you can.'],
  );
  BRAIN_TEASERS.unshift(
    ['swap', 'Treat swap', 'Line up three treats, or more, before the swaps run out.'],
    ['jars', 'Treat jars', 'Pour until every jar holds one kind.'],
    ['leads', 'Tangled leads', 'Drag the pets apart until no leads cross.'],
  );
  for (const [key, place, name, about, sign] of NEW_CHALLENGES) {
    TRIP_CHALLENGES.push([key, place, name, about]);
    CHALLENGE_PLACE[key] = place;
    CHALLENGE_SIGN_SPOTS[place] = sign;
  }
  Object.assign(GAMES, {
    hurdles: hurdleRun,
    burrows: burrowPop,
    tower: treatTower,
    swap: treatSwap,
    jars: treatJars,
    leads: tangledLeads,
    round: keepersRound,
    orders: busyCafe,
    bales: hayBales,
    cairn: trailCairn,
  });
}
