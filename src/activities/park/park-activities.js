/**
 * Things to do
 */
import { ACTIVITIES, cleanUpActivity } from '../home/base-activities.js';
import { kingOfTheMound } from './king-of-the-mound.js';
import { meetTheRegulars } from './meet-the-regulars.js';
import { playInDigPit } from './play-in-dig-pit.js';
import { raceForBall } from './race-for-ball.js';
import { runAgility } from './run-agility.js';
import { runWithPack } from './run-with-pack.js';
import { visitSplashPad } from './visit-splash-pad.js';
import { SPOTS_BY_PLACE, startsActivity, startsSpotAction } from '../../input/tap-targets.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export const MANNERS_CUES = [
  ['bow', 0, '{n} dips into a bow, tail swishing.', 'A bow means “everything after this is a game”.'],
  ['spin', 0, '{n} is bouncing in circles.', 'Loose and bouncy means ready to play.'],
  [
    'tuck',
    1,
    '{n} is crouched low, looking away.',
    'Low and turned away means nervous. Slow, sideways and calm wins that one over.',
  ],
  ['side', 1, '{n} sits, turns their head and yawns.', 'A yawn and a look away means “let’s calm down”.'],
  [
    'stiff',
    2,
    '{n} stands very tall and very still.',
    'Stiff and still means “not now”. Walking on is the polite answer.',
  ],
  [
    'guard',
    2,
    '{n} is lying over a stick, staring.',
    'Guarding a stick means “mine”. Good dogs leave it be.',
  ],
];

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Object.assign(ACTIVITIES, {
    /* call each piece of kit as they reach it */ agil: runAgility,
    /* ball machine: wait for the pop */ launch: raceForBall,
    /* splash pad */ splashp: visitSplashPad,
    /* digging race */ pit: playInDigPit,
    /* king of the hill */ king: kingOfTheMound,
    /* read the dog in front of you */ manners: meetTheRegulars,
    /* the whole pack, flat out */ pack: runWithPack,
  });
  {
    const cl = ['agil', 'launch', 'splashp', 'pit', 'king', 'manners', 'pack'];
    cleanUpActivity.extend(
      (base) =>
        function (k) {
          base(k);
          if (cl.includes(k) && session.gameButtons) {
            session.gameButtons = null;
            drawTray();
          }
        },
    );
  }
  SPOTS_BY_PLACE.park = ((f0) => () => [
    ...f0(),
    {
      n: 'Agility line',
      h: [
        [-6.5, 0.8, -1.7, 0.55],
        [-7.8, 0.4, -1.7, 0.75],
        [-9.75, 0.4, -1.7, 0.8],
      ],
      x: -7.6,
      z: -1.2,
      a: [
        ['Run the line', 2, startsActivity('agil')],
        ['Sniff the hoop', 2, startsSpotAction('sniffO')],
      ],
    },
    {
      n: 'Grassy mound',
      h: [[-8.5, 0.25, 1, 0.75]],
      x: -8.5,
      z: 1,
      top: [-8.5, 0.46, 1],
      a: [
        ['King of the hill', 2, startsActivity('king')],
        ['Hop up', 2, startsSpotAction('up')],
        ['Run circles', 0, startsSpotAction('circle')],
      ],
    },
    {
      n: 'Ball machine',
      h: [[-4.15, 0.4, -1.3, 0.4]],
      x: -4.15,
      z: -1.3,
      a: [
        ['Race for the ball', 2, startsActivity('launch')],
        ['Boop it', 2, startsSpotAction('boop')],
      ],
    },
    {
      n: 'Splash pad',
      h: [
        [8, 0.05, 0.4, 0.7],
        [9.2, 0.05, 0.4, 0.7],
        [8.6, 0.05, 1, 0.6],
      ],
      x: 8.6,
      z: 0.4,
      a: [
        ['Bite the water', 2, startsActivity('splashp')],
        ['Dip a paw', 2, startsSpotAction('dip')],
      ],
    },
    {
      n: 'Digging pit',
      h: [
        [8.2, 0.05, -2.2, 0.55],
        [9.4, 0.05, -2.2, 0.55],
      ],
      x: 8.8,
      z: -2.2,
      a: [
        ['Digging race', 2, startsActivity('pit')],
        ['Dig alone', 0, startsSpotAction('digO')],
        ['Sniff about', 2, startsSpotAction('sniffO')],
      ],
    },
    {
      n: 'Water fountain',
      h: [[6.95, 0.3, -2.6, 0.38]],
      x: 6.95,
      z: -2.6,
      a: [['Have a drink', 2, startsSpotAction('sip')]],
    },
  ])(SPOTS_BY_PLACE.park);
}
