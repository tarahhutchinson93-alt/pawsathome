/** Registers what pets do at the salon and the clinic. */
import { ACTIVITIES } from '../home/base-activities.js';
import { blowDry, brushOut, bubbleBath, finishingSpritz, getHaircut, nailTrim, spaDay } from './grooming.js';
import {
  booster,
  checkIn,
  checkup,
  helpTheDoctor,
  readChart,
  toothCare,
  weighIn,
  xrayPeek,
} from './vet-visit.js';

export function setup() {
  Object.assign(ACTIVITIES, {
    spaday: spaDay,
    spabath: bubbleBath,
    spadry: blowDry,
    spabrush: brushOut,
    spanails: nailTrim,
    spatrim: getHaircut,
    spabows: finishingSpritz,
    vethello: checkIn,
    vetweigh: weighIn,
    vetcheck: checkup,
    vetboost: booster,
    vetteeth: toothCare,
    vetxray: xrayPeek,
    vethelp: helpTheDoctor,
    vetchart: readChart,
  });
}
