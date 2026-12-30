/**
 * More activities
 */
import { ACTIVITIES } from './base-activities.js';
import { goSledding } from './go-sledding.js';
import { playPiano } from './play-piano.js';
import { runTunnel } from './run-tunnel.js';
import { splashInPool } from './splash-in-pool.js';

export const PIANO_NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Object.assign(ACTIVITIES, {
    piano: playPiano,
    tunnel: runTunnel,
    splash: splashInPool,
    sled: goSledding,
  });
}
