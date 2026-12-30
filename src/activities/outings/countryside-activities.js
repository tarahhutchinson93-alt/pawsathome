/**
 * Things to do there
 */
import { chaseBarnMice } from '../farm/chase-barn-mice.js';
import { collectEggs } from '../farm/collect-eggs.js';
import { jumpInHay } from '../farm/jump-in-hay.js';
import { meetTheCow } from '../farm/meet-the-cow.js';
import { pullCart } from '../farm/pull-cart.js';
import { rollInMud } from '../farm/roll-in-mud.js';
import { roundUpSheep } from '../farm/round-up-sheep.js';
import { climbRocks } from '../hike/climb-rocks.js';
import { playWithMarmots } from '../hike/play-with-marmots.js';
import { shoutAtEcho } from '../hike/shout-at-echo.js';
import { visitWaterfall } from '../hike/visit-waterfall.js';
import { walkTheTrail } from '../hike/walk-the-trail.js';
import { watchDeer } from '../hike/watch-deer.js';
import { ACTIVITIES } from '../home/base-activities.js';
import { speak } from '../../audio/voices.js';
import { REWARDS } from '../../config/rewards.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, raycaster, say } from '../../game/session.js';
import { walkableBounds } from '../../house/pathfinding.js';
import {
  SPOTS_BY_PLACE,
  pickSpot,
  startsActivity,
  startsSpotAction,
  tapPoint,
  tapSphere,
} from '../../input/tap-targets.js';
import { OUTINGS, REGULARS } from '../../outings/destinations.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { drive } from '../../pets/personality/breed-drives.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export const pickOne = function* (q, L) {
  let ch = null;
  session.gameButtons = L.map((n, i) => [
    n,
    () => {
      ch = i;
    },
  ]);
  drawTray();
  say(q);
  const t0 = clock.now;
  try {
    while (ch == null && clock.now - t0 < 45) {
      yield seconds(0);
    }
  } finally {
    session.gameButtons = null;
    drawTray();
  }
  return ch == null ? (Math.random() * L.length) | 0 : ch;
};

export const FARM_JOBS = {
  fherd: '{n} takes one look at the sheep and drops into a crouch.',
  cart: '{n} walks straight to the cart and waits for the harness.',
  eggs: '{n}’s nose is already on the case.',
  mice: '{n} heard something small in the hay.',
  fguard: '{n} starts a proper patrol of the fences.',
  cowm: '{n} considers all the jobs, and picks making friends.',
  hay: '{n} heads for the highest place on the farm.',
};

export const FARM_ANIMAL_NAMES = {
  deer: ['Deer', 'deer', 'Creep up quietly'],
  marm: ['Marmot', 'marm', 'Play peekaboo'],
  rab: ['Rabbit', null],
  sheep: ['Sheep', 'fherd', 'Bring in the sheep'],
  cow: ['Cow', 'cowm', 'Say hello'],
  pig: ['Pig', 'mud', 'Join the mud'],
  hen: ['Hen', 'eggs', 'Look for eggs'],
  chick: ['Chick', null],
};

/** Runs once at start-up, in the order listed in app/features.js. */
const moreActivities = {
  climb: climbRocks,
  falls: visitWaterfall,
  echo: shoutAtEcho,
  /* creep while the deer graze, freeze when a head comes up */ deer: watchDeer,
  marm: playWithMarmots,
  /* the long trail: the world goes by, and you call the jumps */ trek: walkTheTrail,
  /* the farm */ fherd: roundUpSheep,
  eggs: collectEggs,
  cart: pullCart,
  mice: chaseBarnMice,
  cowm: meetTheCow,
  mud: rollInMud,
  hay: jumpInHay,
  *job(pet) {
    const D = drive(pet.data);
    const k = pet.model.cat
      ? D.climb > 0.6
        ? 'hay'
        : 'mice'
      : [
          ['herd', 'fherd'],
          ['pull', 'cart'],
          ['nose', 'eggs'],
          ['fetch', 'eggs'],
          ['dig', 'mice'],
          ['guard', 'fguard'],
          ['run', 'fherd'],
          ['lap', 'cowm'],
        ].sort((a, b) => D[b[0]] - D[a[0]])[0][1];
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.delight = 0.6;
    say(FARM_JOBS[k].replace('{n}', pet.data.name));
    yield seconds(1.8);
    yield* ACTIVITIES[k](pet);
  },
  *fguard(pet) {
    const B = walkableBounds();
    setStatus(pet, 'guarding the farm');
    for (const [x, z] of [
      [B.x1 - 0.6, 0.8],
      [2, -1.6],
      [-2.6, -2.1],
      [B.x0 + 0.6, 1],
    ]) {
      walkTo(pet, x, z, false);
      yield untilStill(pet);
      holdPose(pet, 'stand', Math.atan2(x, 0.6));
      yield seconds(0.6);
      holdPose(pet, 'sniff');
      yield seconds(0.6);
    }
    holdPose(pet, 'sit', 0, vec3(0, 0.6, 8));
    pet.open(0.3);
    speak(pet, 'alert');
    yield seconds(1.4);
    pet.look = camera3d.position;
    pet.delight = 0.7;
    earnCoins(REWARDS.farmGuard.coins, 'fguard', REWARDS.farmGuard.cooldownSeconds);
    changeNeed(pet, 'joy', 15);
    say('All quiet. Nothing gets past ' + pet.data.name + '.');
    yield seconds(2);
  },
};

export function setup() {
  Object.assign(ACTIVITIES, moreActivities);
  /* tap things there too */
  {
    const A = (n, h, x, z, a, o = {}) => ({
      n,
      h,
      x,
      z,
      a,
      ...o,
    });
    Object.assign(SPOTS_BY_PLACE, {
      hike: () => [
        A(
          'Lookout rocks',
          [
            [2.35, 0.2, -1.75, 0.5],
            [3.15, 0.4, -2.25, 0.55],
            [4.05, 0.7, -2.35, 0.75],
          ],
          2.9,
          -1.9,
          [
            ['Climb to the top', 2, startsActivity('climb')],
            ['Sniff the rocks', 2, startsSpotAction('sniffO')],
            ['Run circles', 0, startsSpotAction('circle')],
          ],
        ),
        A(
          'Waterfall',
          [
            [-4.6, 0.1, -3.3, 1.1],
            [-4.6, 1.3, -4, 0.9],
            [-4.6, 2.3, -4.1, 0.7],
          ],
          -4.4,
          -2.9,
          [
            ['Splash in the pool', 2, startsActivity('falls')],
            ['Have a drink', 2, startsSpotAction('sip')],
            ['Watch the water', 2, startsSpotAction('watchO')],
          ],
        ),
        A(
          'Marmot burrows',
          [
            [-0.3, 0.1, -3.05, 0.4],
            [0.5, 0.1, -3.05, 0.4],
            [1.3, 0.1, -3.05, 0.4],
          ],
          0.5,
          -2.8,
          [
            ['Play peekaboo', 2, startsActivity('marm')],
            ['Sniff a burrow', 2, startsSpotAction('sniffO')],
            ['Guard it', 0, startsSpotAction('guardO')],
          ],
        ),
        A('Trail sign', [[-2.1, 0.7, -2.95, 0.5]], -2.1, -2.9, [
          ['Hike the long trail', 2, startsActivity('trek')],
          ['Call across the valley', 2, startsActivity('echo')],
          ['Sniff it', 2, startsSpotAction('sniffO')],
        ]),
      ],
      farm: () => [
        A(
          'Hay bales',
          [
            [3.75, 0.4, -2.35, 0.5],
            [4.72, 0.4, -2.42, 0.5],
            [4.24, 1.1, -2.42, 0.5],
          ],
          4.2,
          -2.2,
          [
            ['Climb the hay', 2, startsActivity('hay')],
            ['Mouse patrol', 2, startsActivity('mice')],
            ['Sniff it', 2, startsSpotAction('sniffO')],
          ],
        ),
        A('Chicken coop', [[1.7, 0.7, -3.15, 0.7]], 1.7, -2.9, [
          ['Look for eggs', 2, startsActivity('eggs')],
          ['Guard it', 0, startsSpotAction('guardO')],
          ['Sniff it', 2, startsSpotAction('sniffO')],
        ]),
        A('Mud puddle', [[-3.6, 0.05, 0.35, 0.85]], -3.2, 0.2, [
          ['Roll in the mud', 2, startsActivity('mud')],
          ['Dip a paw', 2, startsSpotAction('dip')],
        ]),
        A('Pumpkin cart', [[-1.6, 0.4, 1.55, 0.6]], -1.4, 1.3, [
          ['Take the cart', 2, startsActivity('cart')],
          ['Sniff the pumpkins', 2, startsSpotAction('sniffO')],
        ]),
        A(
          'Sheep pen',
          [
            [-5.4, 0.35, -4.4, 0.8],
            [-4, 0.35, -4.3, 0.8],
            [-2.7, 0.35, -4.4, 0.7],
          ],
          -3.9,
          -3,
          [
            ['Bring in the sheep', 2, startsActivity('fherd')],
            ['Watch quietly', 2, startsSpotAction('watchO')],
          ],
        ),
        A(
          'Big red barn',
          [
            [4.2, 1.2, -5.2, 1.5],
            [4.2, 3, -5.6, 1.2],
          ],
          4,
          -3.4,
          [
            ['Guard the farm', 0, startsActivity('fguard')],
            ['Mouse patrol', 2, startsActivity('mice')],
            ['Look for birds', 2, startsSpotAction('lookup')],
          ],
        ),
      ],
    });
    pickSpot.extend(
      (base) =>
        function () {
          const b = base();
          if (session.place !== 'yard' || !['hike', 'farm'].includes(session.outingKey)) {
            return b;
          }
          let best = null;
          let bd = 99;
          for (const c of OUTINGS[session.outingKey].crit) {
            const q = FARM_ANIMAL_NAMES[c.k];
            if (!q || !c.o.visible || c.own) {
              continue;
            }
            const w = c.o.position;
            const big = c.k === 'cow' ? 0.62 : c.k === 'deer' ? 0.5 : c.k === 'calf' ? 0.36 : 0.24;
            tapSphere.center.set(w.x, w.y + big * 0.9, w.z);
            tapSphere.radius = big;
            if (!raycaster.ray.intersectSphere(tapSphere, tapPoint)) {
              continue;
            }
            const d = tapPoint.distanceTo(raycaster.ray.origin);
            if (d < bd) {
              bd = d;
              best = {
                n: q[0],
                c,
                x: w.x,
                z: w.z,
                a: [
                  ...(q[1] ? [[q[2], 2, startsActivity(q[1])]] : []),
                  ['Watch quietly', 2, startsSpotAction('watchO')],
                  ['Sniff hello', 2, startsSpotAction('sniffO')],
                ],
              };
            }
          }
          return best && (!b || bd < b.d + 0.6)
            ? {
                s: best,
                d: bd,
              }
            : b;
        },
    );
  }
  REGULARS.push(
    {
      id: 'gMeg',
      breed: 'collie',
      name: 'Meg',
      age: 62,
    },
    {
      id: 'gScout',
      breed: 'aussie',
      name: 'Trek',
      age: 34,
    },
  );
}
