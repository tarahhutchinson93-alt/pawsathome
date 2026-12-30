/** Gentle back-and-forth movement for things that are never quite still. */
import { clock } from '../state/clock.js';

/** Moves between -reach and reach. `pace` is in radians a second, `phase` keeps neighbors out of step. */
export const swing = (pace, reach, phase = 0) => Math.sin(clock.now * pace + phase) * reach;
