/** Registers what there is to do at the zoo, and how its animals sound. */
import { ACTIVITIES } from '../home/base-activities.js';
import { capybaraSoak } from './capybara-soak.js';
import { copyRedPanda } from './copy-red-panda.js';
import { elephantShower } from './elephant-shower.js';
import { feedGiraffe } from './feed-giraffe.js';
import { flamingoBalance } from './flamingo-balance.js';
import { meerkatLookout } from './meerkat-lookout.js';
import { penguinParade } from './penguin-parade.js';
import { rideCarousel, rideTrain } from './rides.js';
import { roaringLesson } from './roaring-lesson.js';
import { readPassport, visitSnackCart } from './small-stops.js';
import { ANIMAL_VOICES } from '../../creatures/animal-behavior.js';

/** Synthesized calls, in the same form as the farm animals: pitch, formants and loudness over time. */
const ZOO_VOICES = {
  lion: {
    d: 1.3,
    f: [
      [0, 70],
      [0.25, 120],
      [0.7, 95],
      [1, 55],
    ],
    F: [
      [0, 320, 700, 1900],
      [0.35, 620, 1000, 2200],
      [1, 280, 620, 1700],
    ],
    g: [
      [0, 0.001],
      [0.2, 1],
      [0.7, 0.8],
      [1, 0.001],
    ],
    r: 0.25,
    rf: 38,
    b: 0.35,
    sub: 0.3,
    v: 0.42,
  },
  elephant: {
    d: 0.9,
    f: [
      [0, 330],
      [0.25, 560],
      [0.7, 620],
      [1, 420],
    ],
    F: [
      [0, 700, 1500, 2700],
      [0.4, 1100, 1900, 3100],
      [1, 700, 1400, 2600],
    ],
    g: [
      [0, 0.001],
      [0.12, 1],
      [0.75, 0.8],
      [1, 0.001],
    ],
    r: 0.12,
    rf: 45,
    b: 0.15,
    v: 0.22,
  },
  penguin: {
    d: 0.3,
    f: [
      [0, 260],
      [0.4, 390],
      [1, 280],
    ],
    F: [
      [0, 800, 1500, 2700],
      [1, 700, 1400, 2500],
    ],
    g: [
      [0, 0.001],
      [0.2, 1],
      [1, 0.001],
    ],
    r: 0.3,
    rf: 60,
    b: 0.2,
    v: 0.2,
  },
};

export function setup() {
  Object.assign(ANIMAL_VOICES, ZOO_VOICES);
  Object.assign(ACTIVITIES, {
    zstamps: readPassport,
    ztrain: rideTrain,
    zcarousel: rideCarousel,
    zgiraffe: feedGiraffe,
    zelephant: elephantShower,
    zlion: roaringLesson,
    zmeerkat: meerkatLookout,
    zpenguin: penguinParade,
    zpanda: copyRedPanda,
    zcapybara: capybaraSoak,
    zflamingo: flamingoBalance,
    zsnack: visitSnackCart,
  });
}
