/** Registers what pets do at the stops in outings/stops. The keys are the same in both places. */
import { ACTIVITIES } from '../home/base-activities.js';
import {
  bounce,
  driveTractor,
  playFrisbee,
  playVolleyball,
  rideSeesaw,
  rideZipLine,
  swingOnTire,
} from './active-stops.js';
import {
  buildIceCream,
  campOut,
  countHoots,
  growGarden,
  guessFootprints,
  pickBouquet,
  playDrums,
  singAtOpenMic,
  talkWithParrot,
} from './gentle-stops.js';

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Object.assign(ACTIVITIES, {
    trampoline: bounce,
    tireSwing: swingOnTire,
    drums: playDrums,
    owl: countHoots,
    zip: rideZipLine,
    camp: campOut,
    volley: playVolleyball,
    icecream: buildIceCream,
    frisbee: playFrisbee,
    seesaw: rideSeesaw,
    garden: growGarden,
    tractor: driveTractor,
    parrot: talkWithParrot,
    prints: guessFootprints,
    stage: singAtOpenMic,
    flowers: pickBouquet,
  });
}
