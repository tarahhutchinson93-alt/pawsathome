/**
 * Growing up
 */
import {
  ADULT_FROM_MONTHS,
  DEFAULT_AGE_MONTHS,
  MAX_SENIOR_STEPS,
  MONTHS_PER_SENIOR_STEP,
  SENIOR_FROM_MONTHS,
  STAGE,
  YOUNG_FROM_MONTHS,
} from '../../config/growth.js';
import { clamp, lerp } from '../../core/helpers.js';
import { STAGE_PROPORTIONS } from '../body/body-builder.js';
import { BREEDS } from '../breeds/base-breeds.js';
import { BASE_BREEDS } from '../breeds/mixed-breeds.js';
import { scaleFromHeight } from '../breeds/real-heights.js';
import { savedGame } from '../../save/game-save.js';

export function stageForAge(months) {
  if (months < YOUNG_FROM_MONTHS) return STAGE.baby;
  if (months < ADULT_FROM_MONTHS) return STAGE.young;
  if (months < SENIOR_FROM_MONTHS) return STAGE.adult;
  return STAGE.senior;
}
export const stageOf = (d) => d.stg ?? stageForAge(d.age ?? DEFAULT_AGE_MONTHS);

/* grown-up weight in kilos for each breed sets how big they are next to each other, a little compressed so a Chihuahua is still easy to see */ export const BREED_WEIGHT_KG =
  {
    berner: 44,
    gsd: 34,
    clumber: 32,
    golden: 31,
    lab: 31,
    boxer: 30,
    doodle: 27,
    pitbull: 26,
    dalmatian: 26,
    husky: 25,
    aussie: 24,
    springer: 22,
    wspringer: 19,
    collie: 18,
    ecocker: 14,
    cocker: 12,
    frenchie: 12,
    corgi: 12,
    beagle: 11,
    shiba: 10,
    pug: 8,
    westie: 8,
    cavalier: 8,
    dachs: 8,
    schnauzer: 7,
    jack: 6.5,
    jackr: 6.5,
    poodle: 3.6,
    yorkie: 3,
    chi: 2.4,
    chib: 2.4,
    chil: 2.6,
    coon: 8.5,
    coons: 8.5,
    ragdoll: 7,
    smoke: 6,
    frblue: 6,
    snow: 5.5,
    persian: 5,
    bengal: 5.5,
    rblue: 4.6,
    siamese: 3.9,
    siamb: 3.9,
    munch: 3.2,
    munchl: 3.3,
  };

export const weightOf = (id) => {
  if (BREED_WEIGHT_KG[id]) {
    return BREED_WEIGHT_KG[id];
  }
  if (id.startsWith('mix:')) {
    const q = id.split(':');
    const a = BREED_WEIGHT_KG[q[1]] || (BASE_BREEDS[q[1]] && BASE_BREEDS[q[1]].k === 'cat' ? 4.5 : 15);
    const b = BREED_WEIGHT_KG[q[2]] || (BASE_BREEDS[q[2]] && BASE_BREEDS[q[2]].k === 'cat' ? 4.5 : 15);
    const t = q[4] === 'a' ? 0.25 : q[4] === 'b' ? 0.75 : 0.5;
    return Math.exp(lerp(Math.log(a), Math.log(b), t));
  }
  if (id.startsWith('pic:')) {
    const b = BREEDS[id];
    return (b && b.pic && BREED_WEIGHT_KG[b.pic.base]) || (b && b.k === 'cat' ? 4.5 : 15);
  }
  const b = BREEDS[id];
  return b && b.k === 'cat' ? 4.5 : 15;
};

export const adultScale = (id) => scaleFromHeight(id) || 1.12 * (weightOf(id) / 30) ** 0.24;

/* how much of their final height they have at each age. Small breeds finish sooner */ export const growthAt =
  (m, sz) => {
    const P = [
      [0, 0.4],
      [2, 0.54],
      [4, 0.69],
      [6, 0.81],
      [9, 0.91],
      [12, 0.97],
      [18, 1],
    ];
    let i = 0;
    while (i < P.length - 2 && m > P[i + 1][0]) {
      i++;
    }
    const f = lerp(P[i][1], P[i + 1][1], clamp((m - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1));
    return f + (1 - f) * clamp((1 - sz) * 0.6, 0, 0.25);
  };

export const petScale = (d) => {
  const a = d.age ?? 3;
  const s = stageOf(d);
  const z = adultScale(d.breed);
  return Math.max(
    0.4,
    ((z * growthAt(a, z) * STAGE_PROPORTIONS.H[2]) / STAGE_PROPORTIONS.H[s]) * (s === 3 ? 0.965 : 1),
  );
};

/** 0 before old age, then 1 to 4 as the years add up. */
export function seniorLevel(data) {
  if (stageOf(data) !== STAGE.senior) return 0;
  const monthsPast = (data.age || SENIOR_FROM_MONTHS) - SENIOR_FROM_MONTHS;
  return 1 + clamp(Math.floor(monthsPast / MONTHS_PER_SENIOR_STEP), 0, MAX_SENIOR_STEPS);
}

/** How much age shows and slows a pet, from 0 to 1. */
export const seniorAmount = (d) => seniorLevel(d) / (MAX_SENIOR_STEPS + 1);
export const babyAmount = (d) => (stageOf(d) === 0 ? clamp(1.15 - (d.age || 2) / 8, 0.3, 1) : 0);

export const stageName = (d) => {
  const c = BREEDS[d.breed].k === 'cat';
  return [
    c ? 'Kitten' : 'Puppy',
    c ? 'Young cat' : 'Young dog',
    c ? 'Adult cat' : 'Adult dog',
    c ? 'Senior cat' : 'Senior dog',
  ][stageOf(d)];
};

export const ageText = (d) => {
  const a = Math.floor(d.age);
  const y = (a / 12) | 0;
  const m = a % 12;
  return y
    ? y + (y === 1 ? ' year' : ' years') + (m ? ' ' + m + (m === 1 ? ' month' : ' months') : '')
    : a + (a === 1 ? ' month' : ' months');
};

export /* hours of play between birthdays. Pets only age while you are playing */
const GROWTH_SPEEDS = {
  off: ['Stay this age', 0],
  slow: ['Slowly', 20],
  normal: ['Normally', 10],
  fast: ['Quickly', 3],
};

export const hoursPerBirthday = () => (GROWTH_SPEEDS[savedGame.grow] || GROWTH_SPEEDS.normal)[1];
export const monthsToBirthday = (d) => (d.nb === 6 ? 4 : d.nb === 12 ? 6 : 12);
export const monthsPerHour = (d) => (hoursPerBirthday() ? monthsToBirthday(d) / hoursPerBirthday() : 0);
