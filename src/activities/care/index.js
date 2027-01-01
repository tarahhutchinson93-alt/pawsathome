/** Registers what pets do at the salon and the clinic. */
import { ACTIVITIES } from '../home/base-activities.js';
import {
  blowDry,
  brushOut,
  bubbleBath,
  earTidy,
  finishingSpritz,
  getHaircut,
  nailTrim,
  pawBalm,
  spaDay,
  washAndBrush,
} from './grooming.js';
import {
  booster,
  checkIn,
  checkup,
  chooseTroubles,
  healthQuiz,
  helpTheDoctor,
  readChart,
  toothCare,
  treatTrouble,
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
    vettreat: treatTrouble,
    vetquiz: healthQuiz,
    vettroubles: chooseTroubles,
    spatidy: washAndBrush,
    spaears: earTidy,
    spapaws: pawBalm,
  });
}
