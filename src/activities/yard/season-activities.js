/**
 * Things to do in each season
 */
import { ACTIVITIES } from '../home/base-activities.js';
import { eatMelon } from './eat-melon.js';
import { rollPumpkin } from './roll-pumpkin.js';
import { runSprinkler } from './run-sprinkler.js';
import { smellFlowers } from './smell-flowers.js';
import { splashInPuddles } from './splash-in-puddles.js';

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Object.assign(ACTIVITIES, {
    bloom: smellFlowers,
    puddle: splashInPuddles,
    sprink: runSprinkler,
    melon: eatMelon,
    pump: rollPumpkin,
  });
}
