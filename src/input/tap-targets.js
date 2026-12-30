/**
 * Tap anything outside every place lists its things: name, where to look for the tap (balls of x,y,z,size), where it stands, and what can be done
 */
import * as THREE from 'three';
import { startActivity } from '../activities/home/base-activities.js';
import { sound } from '../audio/sound-effects.js';
import { REWARDS } from '../config/rewards.js';
import { extensible } from '../core/extensible.js';
import { byId, clamp, lerp, pick, randomBetween, vec3 } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { visitor } from '../creatures/visitors.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d, canvas, canvasTexture, scene } from '../engine/renderer.js';
import { earnCoins } from '../game/coins.js';
import { changeNeed, raycaster, say } from '../game/session.js';
import { BOWL_KINDS, bowlMesh } from '../house/bowls.js';
import { ACTIONS_BY_ITEM, openItemMenu } from '../house/object-actions.js';
import { freeCell, walkableBounds } from '../house/pathfinding.js';
import { petsHere } from '../house/travel.js';
import { groundPoint, pickPet } from './pointer-input.js';
import { OUTINGS } from '../outings/destinations.js';
import { startMeeting } from '../pets/behavior/decisions.js';
import { angleTo, chatter, playSolo, setStatus } from '../pets/behavior/furniture-use.js';
import { drinkWater } from '../pets/care/daily-care.js';
import { favoredItem } from '../pets/personality/affinities.js';
import { angleToCamera } from '../pets/personality/persona-habits.js';
import {
  finishScript,
  holdPose,
  playScript,
  scripts,
  untilStill,
  walkTo,
} from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { pointer } from '../state/pointer.js';
import { props } from '../state/props.js';
import { roomState } from '../state/room-state.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';
import { taps } from '../state/taps.js';
import { createElement, selectPet } from '../ui/hud.js';
import { drawTray, setMenu } from '../ui/toolbar.js';

export const startsActivity = (k) => () => startActivity(k);
export const startsSpotAction = (f) => (S0) => performSpotAction(session.selectedPet, f, S0);

export const treeSpot = (n, x, z, r = 0.7) => ({
  n,
  h: [
    [x, 0.7, z, r * 0.7],
    [x, 1.7, z, r],
    [x, 2.6, z, r],
  ],
  x,
  z,
  a: [
    ['Sniff all around it', 2, startsSpotAction('sniffO')],
    ['Run circles', 0, startsSpotAction('circle')],
    ['Scratch the trunk', 1, startsSpotAction('claw')],
    ['Look up for birds', 2, startsSpotAction('lookup')],
    ['Dig at the roots', 0, startsSpotAction('digO')],
  ],
});

export const SPOTS_BY_PLACE = {
  yard: () => [
    {
      n: 'Little house',
      h: [
        [4.5, 0.6, -2.75, 0.95],
        [4.5, 1.3, -2.75, 0.7],
      ],
      x: 4.5,
      z: -2.4,
      a: [
        ['Go inside', 2, startsActivity('house')],
        ['Sniff the door', 2, startsSpotAction('sniffO')],
        ['Run circles', 0, startsSpotAction('circle')],
        ['Guard it', 0, startsSpotAction('guardO')],
      ],
    },
    season.isWinter
      ? {
          n: 'Snowman',
          h: [
            [-4.7, 0.4, -2.8, 0.5],
            [-4.7, 1.1, -2.8, 0.42],
            [-4.7, 1.6, -2.8, 0.3],
          ],
          x: -4.7,
          z: -2.7,
          a: [
            ['Sniff the snowman', 2, startsSpotAction('sniffO')],
            ['Boop it', 2, startsSpotAction('boop')],
            ['Run circles', 0, startsSpotAction('circle')],
            ['Bow to it', 0, startsSpotAction('guardO')],
          ],
        }
      : {
          n: 'Garden bench',
          h: [[-4.7, 0.35, -2.8, 0.55]],
          x: -4.7,
          z: -2.8,
          top: [-4.7, 0.5, -2.8],
          a: [
            ['Hop up', 2, startsSpotAction('up')],
            ['Nap beside it', 2, startsSpotAction('shade')],
            ['Sniff underneath', 2, startsSpotAction('sniffO')],
          ],
        },
    treeSpot('Big tree', -4.9, -4.9, 1),
    treeSpot('Shady tree', 4.4, -5, 1),
    {
      n: 'Fence',
      h: [
        [-1.6, 0.6, -3.95, 0.55],
        [-0.6, 0.6, -3.95, 0.55],
        [0.4, 0.6, -3.95, 0.55],
        [2.4, 0.6, -3.95, 0.55],
      ],
      x: 0.2,
      z: -3.6,
      a: [
        ['Peek through the fence', 2, startsSpotAction('lookup')],
        ['Sniff along it', 2, startsSpotAction('sniffO')],
        ...(season.isWinter
          ? []
          : season.index === 0
            ? [['Smell the flowers', 2, startsActivity('bloom')]]
            : [['Nibble the grass', 2, (p) => playSolo(session.selectedPet, 'munch')]]),
      ],
    },
    ...(season.index === 2
      ? [
          {
            n: 'Pumpkins',
            h: [
              [-3.6, 0.25, -2.8, 0.45],
              [3.35, 0.25, -3.05, 0.35],
            ],
            x: -3.6,
            z: -2.7,
            a: [
              ['Push a pumpkin', 2, startsActivity('pump')],
              ['Boop it', 2, startsSpotAction('boop')],
              ['Sniff it', 2, startsSpotAction('sniffO')],
            ],
          },
        ]
      : []),
  ],
  park: () => [
    {
      n: 'Park bench',
      h: [[-4.4, 0.5, -3.1, 0.75]],
      x: -4.4,
      z: -3,
      top: [-4.4, 0.5, -3],
      a: [
        ['Hop up', 2, startsSpotAction('up')],
        ['Nap beside it', 2, startsSpotAction('shade')],
        ['Sniff underneath', 2, startsSpotAction('sniffO')],
      ],
    },
    {
      n: 'Fire hydrant',
      h: [[-2.2, 0.3, -2.75, 0.35]],
      x: -2.2,
      z: -2.75,
      a: [
        ['Read the news', 2, startsActivity('news')],
        ['Boop it', 2, startsSpotAction('boop')],
        ['Run circles', 0, startsSpotAction('circle')],
      ],
    },
    {
      n: 'Duck pond',
      h: [
        [4.6, 0.05, -3.6, 1.2],
        [3.7, 0.05, -3.6, 0.7],
        [5.5, 0.05, -3.6, 0.7],
      ],
      x: 4.2,
      z: -2.6,
      a: [
        ['Say hello to the ducks', 2, startsActivity('ducks')],
        ['Dip a paw', 2, startsSpotAction('dip')],
        ['Watch quietly', 2, startsSpotAction('watchO')],
        ['Have a drink', 2, startsSpotAction('sip')],
      ],
    },
    treeSpot('Tree', 1.1, -3.7, 0.85),
  ],
  beach: () => [
    {
      n: 'Beach towel',
      h: [
        [-3.5, 0.1, -0.7, 0.65],
        [-3.6, 0.1, -1.2, 0.6],
      ],
      x: -3.5,
      z: -0.7,
      a: [
        ['Nap on the towel', 2, startsActivity('towel')],
        ['Roll on it', 0, startsActivity('roll')],
      ],
    },
    {
      n: 'Umbrella',
      h: [
        [-4.6, 1.1, -1.75, 0.5],
        [-4.6, 2, -1.75, 1],
      ],
      x: -4.6,
      z: -1.7,
      a: [
        ['Rest in the shade', 2, startsSpotAction('shade')],
        ['Sniff the pole', 2, startsSpotAction('sniffO')],
      ],
    },
    {
      n: 'Sandcastle',
      h: [[2.9, 0.3, -1.3, 0.5]],
      x: 2.9,
      z: -1.3,
      a: [
        ['Play with it', 2, startsActivity('castle')],
        ['Guard it', 0, startsSpotAction('guardO')],
        ['Boop a tower', 1, startsSpotAction('boop')],
        ['Sniff it', 2, startsSpotAction('sniffO')],
      ],
    },
    {
      n: 'Palm tree',
      h: [
        [5.9, 0.8, -2, 0.5],
        [6.05, 2.2, -2, 0.6],
        [6.1, 3.3, -2, 1],
      ],
      x: 5.9,
      z: -2,
      a: treeSpot('', 0, 0).a,
    },
    {
      n: 'Sea',
      sea: 1,
      x: 0.4,
      z: -2.6,
      a: [
        ['Go for a swim', 0, startsActivity('swim')],
        ['Touch the sea', 1, startsActivity('swim')],
        ['Chase the waves', 2, startsActivity('waves')],
        ['Watch the boat', 2, startsSpotAction('lookup')],
      ],
    },
  ],
  woods: () => [
    {
      n: 'Fallen log',
      h: [
        [-4.4, 0.3, -2.45, 0.45],
        [-3.4, 0.3, -2.35, 0.45],
        [-2.4, 0.3, -2.25, 0.45],
      ],
      x: -3.4,
      z: -2.35,
      a: [
        ['Balance along it', 2, startsActivity('log')],
        ['Sniff inside', 2, startsSpotAction('sniffO')],
        ['Scratch it', 1, startsSpotAction('claw')],
        ['Dig under it', 0, startsSpotAction('digO')],
      ],
    },
    {
      n: 'Tree stump',
      h: [[1.6, 0.25, -3, 0.48]],
      x: 1.6,
      z: -3,
      top: [1.6, 0.44, -3],
      a: [
        ['Hop up', 2, startsSpotAction('up')],
        ['Sniff the rings', 2, startsSpotAction('sniffO')],
      ],
    },
    {
      n: 'Stream',
      h: [
        [-2.4, 0.05, -4.5, 0.7],
        [-1.2, 0.05, -4.5, 0.7],
        [0, 0.05, -4.5, 0.7],
        [1.2, 0.05, -4.5, 0.7],
        [2.6, 0.05, -4.5, 0.7],
        [-3.8, 0.05, -4.5, 0.7],
        [4, 0.05, -4.5, 0.7],
      ],
      x: -0.6,
      z: -3.6,
      a: [
        ['Have a drink', 2, startsActivity('stream')],
        ['Dip a paw', 2, startsSpotAction('dip')],
        ['Watch the water', 2, startsSpotAction('watchO')],
      ],
    },
    treeSpot('Old oak', 4.2, -2.9, 0.95),
    treeSpot('Tall tree', -6.4, -3.4, 1),
  ],
};

export const currentSpots = () =>
  session.place === 'yard' && SPOTS_BY_PLACE[session.outingKey] ? SPOTS_BY_PLACE[session.outingKey]() : [];

export /* what they do there */
const SPOT_ACTIONS = {
  *sniffO(pet, s) {
    yield* walkToSpot(pet, s);
    holdPose(pet, 'sniff', angleTo(pet, s));
    yield seconds(1.3);
    const q = freeCell(pet.pos.x + (pet.pos.x > s.x ? -0.7 : 0.7), pet.pos.z);
    walkTo(pet, q[0], q[1], false, pet.model.cat ? null : 'sniff');
    yield untilStill(pet);
    holdPose(pet, 'sniff', angleTo(pet, s));
    for (let i = 0; i < 3; i++) {
      emitParticles('q', pet.headPos(), 1, {
        z: 0.13,
      });
      yield seconds(0.55);
    }
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.headTiltTimer = 1.3;
    pet.headTiltAngle = 0.33;
    changeNeed(pet, 'joy', 5);
    say(
      pick([
        pet.data.name + ' has filed a full report.',
        'Very interesting, apparently.',
        'Someone else was here. ' + pet.data.name + ' knows who.',
      ]),
    );
    yield seconds(1.7);
  },
  *circle(pet, s) {
    yield* walkToSpot(pet, s);
    holdPose(pet, 'bow', angleTo(pet, s));
    pet.wiggleTimer = 0.7;
    yield seconds(0.8);
    const b = walkableBounds();
    const r = 1.25;
    const c = {
      x: clamp(s.x, b.x0 + r, b.x1 - r),
      z: clamp(s.z + 1.2, b.z0 + 0.95, b.z1 - 0.95),
    };
    setStatus(pet, 'running circles');
    for (let t = 0; t < 5.2; t += clock.frameSeconds) {
      const a = Math.atan2(pet.pos.x - c.x, pet.pos.z - c.z) + 0.55;
      const x = c.x + Math.sin(a) * r;
      const z = c.z + Math.cos(a) * r * 0.8;
      pet.activity = 'do';
      pet.pose = 'stand';
      pet.fast = true;
      pet.look = null;
      pet.wantYaw = Math.atan2(x - pet.pos.x, z - pet.pos.z);
      pet.forcedSpeed = 2.3;
      yield seconds(0);
    }
    pet.forcedSpeed = 0;
    yield seconds(0.4);
    pet.delight = 1;
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    sound.voice(pet);
    changeNeed(pet, 'joy', 10);
    changeNeed(pet, 'energy', -5);
    say('Round and round! ' + pet.data.name + ' won, whatever the game was.');
    yield seconds(1.6);
  },
  *claw(pet, s) {
    yield* walkToSpot(pet, s);
    holdPose(pet, 'claw', angleTo(pet, s));
    setStatus(pet, 'sharpening claws');
    for (let i = 0; i < 9; i++) {
      sound.tone(randomBetween(900, 600), 300, 0.05, 'sawtooth', 0.02);
      emitParticles('dirt', vec3(lerp(pet.pos.x, s.x, 0.45), 0.4, lerp(pet.pos.z, s.z, 0.45)), 1, {
        z: 0.05,
        g: 3,
      });
      yield seconds(0.27);
    }
    holdPose(pet, 'stretch');
    yield seconds(1.3);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.slowBlink();
    changeNeed(pet, 'joy', 9);
    say('Freshly sharpened, and signed.');
    yield seconds(1.5);
  },
  *lookup(pet, s) {
    yield* walkToSpot(pet, s);
    const y = angleTo(pet, s);
    holdPose(pet, 'sit', y, vec3(s.x, s.sea ? 0.6 : 2.4, s.z - (s.sea ? 9 : 0.4)));
    setStatus(pet, s.sea ? 'watching the boat' : 'looking for birds');
    yield seconds(1.6);
    if (pet.model.cat) {
      chatter(pet);
      yield seconds(1.4);
    } else {
      holdPose(pet, s.sea ? 'sit' : 'reach', y);
      yield seconds(0.9);
      pet.open(0.3);
      sound.voice(pet);
      yield seconds(0.8);
    }
    holdPose(pet, 'sit', y);
    pet.headTiltTimer = 1.4;
    pet.headTiltAngle = -0.3;
    yield seconds(1.6);
    pet.wantYaw = angleToCamera(pet);
    pet.look = camera3d.position;
    changeNeed(pet, 'joy', 6);
    say(
      pick([
        'Nothing yet. ' + pet.data.name + ' will keep checking.',
        pet.data.name + ' heard something. Probably.',
      ]),
    );
    yield seconds(1.5);
  },
  *digO(pet, s) {
    yield* walkToSpot(pet, s);
    holdPose(pet, 'dig', angleTo(pet, s));
    setStatus(pet, 'digging');
    for (let i = 0; i < 11; i++) {
      emitParticles(
        'dirt',
        vec3(pet.pos.x + Math.sin(pet.yaw) * 0.3, 0.12, pet.pos.z + Math.cos(pet.yaw) * 0.3),
        2,
        {
          z: 0.09,
          g: 4,
          vy: 1.2,
        },
      );
      sound.tone(randomBetween(180, 130), 80, 0.05, 'triangle', 0.05);
      yield seconds(0.24);
    }
    changeNeed(pet, 'clean', -6);
    changeNeed(pet, 'joy', 8);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    if (chance(0.4)) {
      earnCoins(REWARDS.digOutdoors.coins, 'digO', REWARDS.digOutdoors.cooldownSeconds);
      pet.delight = 1;
      emitParticles('star', pet.headPos(), 6);
      say(pet.data.name + ' dug up two coins!');
    } else {
      say('A very good hole. Nothing in it, but a very good hole.');
    }
    yield seconds(1.7);
  },
  *up(pet, s) {
    yield* walkToSpot(pet, s);
    const [x, y, z] = s.top;
    const o = [pet.pos.x, pet.pos.z];
    holdPose(pet, 'crouch', angleTo(pet, s));
    pet.wiggleTimer = 0.5;
    yield seconds(0.6);
    pet.free = true;
    pet.leap(x, y, z);
    yield () => !pet.leapArc;
    holdPose(pet, 'sit', 0, camera3d.position);
    setStatus(pet, 'enjoying the view');
    pet.wag = 1;
    yield seconds(2.2);
    if (pet.model.cat) {
      holdPose(pet, 'groom');
      yield seconds(2.2);
    } else {
      pet.open(0.3);
      sound.voice(pet);
      yield seconds(1.4);
    }
    holdPose(pet, 'lie', 0.35);
    yield seconds(3);
    changeNeed(pet, 'joy', 8);
    changeNeed(pet, 'energy', 5);
    if (pet === session.selectedPet) {
      say('King of the ' + s.n.toLowerCase() + '.');
    }
    holdPose(pet, 'stand', 0);
    yield seconds(0.4);
    pet.leap(o[0], 0, o[1]);
    yield () => !pet.leapArc;
    pet.free = false;
    yield seconds(0.3);
  },
  *shade(pet, s) {
    yield* walkToSpot(pet, s);
    pet.spinT = 1;
    yield seconds(1.2);
    holdPose(pet, 'lie', randomBetween(0.5, -0.5), null);
    setStatus(pet, 'resting in the shade');
    for (let i = 0; i < 4; i++) {
      if (pet.model.cat) {
        pet.slowBlink();
      }
      yield seconds(1.4);
    }
    if (chance(0.5)) {
      pet.yawn();
    }
    yield seconds(1.6);
    changeNeed(pet, 'energy', 14);
    changeNeed(pet, 'joy', 4);
    holdPose(pet, 'stretch');
    yield seconds(1.3);
    holdPose(pet, 'sit', 0, camera3d.position);
    yield seconds(0.8);
  },
  *boop(pet, s) {
    yield* walkToSpot(pet, s);
    holdPose(pet, pet.model.cat ? 'five' : 'snoop', angleTo(pet, s));
    yield seconds(0.6);
    sound.tone(700, 900, 0.07, 'triangle', 0.14);
    emitParticles('star', vec3(lerp(pet.pos.x, s.x, 0.5), 0.5, lerp(pet.pos.z, s.z, 0.5)), 2);
    yield seconds(0.6);
    pet.hop(0.2);
    if (!pet.model.cat) {
      pet.wiggleTimer = 0.8;
    }
    yield seconds(0.7);
    holdPose(pet, pet.model.cat ? 'five' : 'bow', angleTo(pet, s));
    yield seconds(1);
    holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
    pet.headTiltTimer = 1.5;
    pet.headTiltAngle = 0.35;
    changeNeed(pet, 'joy', 7);
    say('Boop. No reaction. ' + pet.data.name + ' finds this suspicious.');
    yield seconds(1.5);
  },
  *guardO(p, s) {
    yield* walkToSpot(p, s);
    holdPose(p, 'bow', angleTo(p, s));
    p.wiggleTimer = 0.8;
    yield seconds(1.2);
    holdPose(p, 'sit', 0, null);
    setStatus(p, 'on guard');
    for (let i = 0; i < 4; i++) {
      p.look = vec3(randomBetween(5, -5), 0.6, 4);
      yield seconds(1.2);
      if (i === 2) {
        p.open(0.3);
        sound.voice(p);
      }
    }
    changeNeed(p, 'joy', 7);
    p.look = camera3d.position;
    say('Nobody is getting past ' + p.data.name + '.');
    yield seconds(1.4);
  },
  *dip(pet, s) {
    yield* walkToSpot(pet, s);
    const y = angleTo(pet, s);
    for (let i = 0; i < 4; i++) {
      holdPose(pet, 'five', y, vec3(s.x, 0, s.z));
      yield seconds(0.45);
      sound.splash();
      emitParticles(
        'drop',
        vec3(pet.pos.x + Math.sin(pet.yaw) * 0.5, 0.12, pet.pos.z + Math.cos(pet.yaw) * 0.5),
        4,
        {
          z: 0.07,
          g: 3.4,
          vy: 1,
        },
      );
      yield seconds(0.45);
    }
    holdPose(pet, 'stand');
    pet.shake2 = 0.6;
    yield seconds(0.7);
    holdPose(pet, pet.model.cat ? 'groom' : 'sit', angleToCamera(pet), camera3d.position);
    changeNeed(pet, 'joy', 7);
    say(
      pet.model.cat
        ? 'Wet. Confirmed. Never again. Maybe once more.'
        : 'Splash! ' + pet.data.name + ' approves of water.',
    );
    yield seconds(1.8);
  },
  *sip(p, s) {
    yield* walkToSpot(p, s);
    holdPose(p, 'eat', angleTo(p, s), null);
    setStatus(p, 'having a drink');
    for (let i = 0; i < 6; i++) {
      emitParticles(
        'drop',
        vec3(p.pos.x + Math.sin(p.yaw) * 0.45, 0.1, p.pos.z + Math.cos(p.yaw) * 0.45),
        1,
        {
          z: 0.05,
          g: 3,
          vy: 0.7,
        },
      );
      yield seconds(0.45);
    }
    changeNeed(p, 'water', 22);
    holdPose(p, 'sit', angleToCamera(p), camera3d.position);
    yield seconds(1.2);
  },
  *watchO(pet, s) {
    yield* walkToSpot(pet, s);
    const y = angleTo(pet, s);
    holdPose(pet, pet.model.cat ? 'crouch' : 'sit', y, vec3(s.x, 0.1, s.z));
    setStatus(pet, 'watching quietly');
    for (let i = 0; i < 4; i++) {
      if (pet.model.cat) {
        pet.wiggleTimer = 0.3;
      }
      yield seconds(1.5);
    }
    changeNeed(pet, 'joy', 6);
    pet.headTiltTimer = 1.2;
    pet.headTiltAngle = 0.3;
    yield seconds(1);
  },
  *creepw(pet) {
    const w = visitor.o;
    setStatus(pet, 'creeping closer');
    for (let t = 0; t < 9 && visitor.on; t += clock.frameSeconds) {
      const d = Math.hypot(w.position.x - pet.pos.x, w.position.z - pet.pos.z);
      pet.activity = 'do';
      pet.pose = 'crouch';
      pet.look = w.position;
      pet.wantYaw = angleTo(pet, w.position);
      pet.forcedSpeed = d > 0.75 ? 0.42 : 0;
      if (d < 0.8) {
        pet.forcedSpeed = 0;
        break;
      }
      yield seconds(0);
    }
    pet.forcedSpeed = 0;
    if (visitor.on && Math.hypot(w.position.x - pet.pos.x, w.position.z - pet.pos.z) < 1) {
      holdPose(pet, 'snoop', angleTo(pet, w.position), w.position);
      yield seconds(1.5);
      emitParticles('heart', pet.headPos(), 4);
      changeNeed(pet, 'joy', 14);
      say('Nose to nose! A new friend, for a second.');
      yield seconds(1);
      visitor.flee = 1;
    } else {
      say('Gone. ' + pet.data.name + ' was so close.');
    }
    holdPose(pet, 'sit', null, camera3d.position);
    yield seconds(1.8);
  },
  *watchw(p) {
    setStatus(p, 'watching quietly');
    for (let t = 0; t < 8 && visitor.on; t += clock.frameSeconds) {
      holdPose(p, p.model.cat ? 'crouch' : 'sit', angleTo(p, visitor.o.position), visitor.o.position);
      yield seconds(0);
    }
    if (p.model.cat) {
      chatter(p);
    }
    changeNeed(p, 'joy', 6);
    yield seconds(1);
  },
  *goTo(pet, s) {
    walkTo(pet, s.x, s.z, Math.hypot(pet.pos.x - s.x, pet.pos.z - s.z) > 2.2);
    yield untilStill(pet);
    holdPose(pet, 'sit', clamp(angleTo(pet, camera3d.position), -1.2, 1.2), camera3d.position);
    pet.delight = 0.35;
    yield seconds(2.6);
  },
};

export function* walkToSpot(p, s) {
  const b = walkableBounds();
  const dx = p.pos.x - s.x;
  const k = clamp(dx, -0.55, 0.55);
  const q = freeCell(clamp(s.x + k, b.x0, b.x1), clamp(s.z + 0.75, b.z0, b.z1));
  walkTo(p, q[0], q[1], Math.hypot(p.pos.x - q[0], p.pos.z - q[1]) > 2.4 && !p.model.cat);
  yield untilStill(p);
}

export function performSpotAction(pet, f, s) {
  if (!pet || pet.activity === 'bath') {
    return;
  }
  sound.pop();
  for (const q of [...scripts]) {
    if (q.ps.includes(pet) || q.stage) {
      finishScript(q);
    }
  }
  const g = playScript(
    [pet],
    f === 'goTo' ? SPOT_ACTIONS[f](pet, s) : favoredItem(pet, SPOT_ACTIONS[f](pet, s), s, ''),
    () => {
      pet.free = false;
      pet.forcedSpeed = 0;
      if (pet.pos.y > 0.02 && !pet.leapArc) {
        pet.pos.y = 0;
      }
    },
  );
  g.key = 'spot';
}
/* find what was tapped */

export /* find what was tapped */
const tapSphere = new THREE.Sphere(vec3(0, 0, 0), 1);

export const tapPoint = vec3(0, 0, 0);

export const pickSpot = extensible(function () {
  const r = raycaster.ray;
  let best = null;
  let bd = 99;
  const t = (x, y, z, rad, o) => {
    tapSphere.center.set(x, y, z);
    tapSphere.radius = rad;
    if (!r.intersectSphere(tapSphere, tapPoint)) {
      return;
    }
    const d = tapPoint.distanceTo(r.origin);
    if (d < bd) {
      bd = d;
      best = o;
    }
  };
  if (session.place === 'yard') {
    if (visitor.on && visitor.o.visible) {
      const w = visitor.o.position;
      t(w.x, w.y + 0.12, w.z, 0.3, {
        n: visitor.k === 'fly' ? 'Butterfly' : visitor.k === 'bird' ? 'Bird' : 'Squirrel',
        w: 1,
        a: [
          [
            'Chase it',
            2,
            () => {
              visitor.by = session.selectedPet;
              playSolo(session.selectedPet, 'chasew');
            },
          ],
          ['Creep closer', 2, startsSpotAction('creepw')],
          ['Watch quietly', 2, startsSpotAction('watchw')],
        ],
      });
    }
    for (const c of OUTINGS[session.outingKey].crit || []) {
      const w = c.o.position;
      if (c.o.visible) {
        t(
          w.x,
          w.y + 0.12,
          w.z,
          0.26,
          c.k === 'duck'
            ? {
                n: 'Duck',
                x: 4.2,
                z: -2.6,
                a: [
                  ['Say hello', 2, startsActivity('ducks')],
                  ['Watch quietly', 2, startsSpotAction('watchO')],
                ],
              }
            : c.k === 'crab'
              ? {
                  n: 'Crab',
                  x: w.x,
                  z: w.z,
                  a: [
                    ['Follow it', 2, startsActivity('crab')],
                    ['Boop it', 2, startsSpotAction('boop')],
                    ['Watch quietly', 2, startsSpotAction('watchO')],
                  ],
                }
              : {
                  n: 'Squirrel',
                  x: w.x,
                  z: w.z,
                  a: [
                    ['Chase it', 2, startsActivity('squirrel')],
                    ['Watch quietly', 2, startsSpotAction('watchO')],
                  ],
                },
        );
      }
    }
    for (const s of currentSpots()) {
      for (const h of s.h || []) {
        t(h[0], h[1], h[2], h[3], s);
      }
    }
    if (!best || bd > 40) {
      const g = groundPoint();
      if (g && session.outingKey === 'beach' && g.z < -3) {
        best = currentSpots().find((s) => s.sea);
        bd = r.origin.distanceTo(g);
      }
    }
  }
  return best
    ? {
        s: best,
        d: bd,
      }
    : null;
});

export function pickItemAt() {
  let bi = null;
  let bd = 99;
  if (session.place !== 'yard') {
    for (const it of roomState.items) {
      if (it.F.flat) {
        continue;
      }
      const q = raycaster.intersectObject(it.o, true)[0];
      if (q && q.distance < bd && (it.k === 'wardrobe' || it.F.use || ACTIONS_BY_ITEM[it.k])) {
        bd = q.distance;
        bi = it;
      }
    }
  }
  return bi
    ? {
        it: bi,
        d: bd,
      }
    : null;
}

export function pickBowl() {
  if (!props.bowls.visible) {
    return null;
  }
  const hits = BOWL_KINDS.map((kind) => ({
    kind,
    d: raycaster.intersectObject(bowlMesh(kind), true)[0]?.distance ?? Infinity,
  }));
  const nearest = hits.sort((a, b) => a.d - b.d)[0];
  return nearest.d < Infinity ? nearest : null;
}
/* a tap that wasn't a stroke: things first, then the ground */

export /* a tap that wasn't a stroke: things first, then the ground */
const tapWorld = extensible(function () {
  if (
    !session.selectedPet ||
    session.gameButtons ||
    session.tool !== 'pet' ||
    session.mode !== 'play' ||
    session.isPartyOn
  ) {
    return false;
  }
  const b = pickBowl();
  const i = pickItemAt();
  const s = pickSpot();
  const L = [b, i, s].filter(Boolean).sort((a, c) => a.d - c.d)[0];
  if (L === b && b) {
    sound.pop();
    if (b.kind === 'water') {
      drinkWater();
    } else {
      setMenu('food');
    }
    return true;
  }
  if (L === i && i) {
    openItemMenu(i.it);
    return true;
  }
  if (L === s && s) {
    taps.openSpot = s.s;
    taps.openItem = null;
    sound.pop();
    drawTray();
    say(s.s.n + ': what should ' + session.selectedPet.data.name + ' do?');
    return true;
  }
  const g = groundPoint();
  if (!g) {
    return false;
  }
  const B = walkableBounds();
  if (g.x < B.x0 - 0.6 || g.x > B.x1 + 0.6 || g.z < B.z0 - 0.5 || g.z > B.z1 + 0.7) {
    return false;
  }
  const c = freeCell(clamp(g.x, B.x0, B.x1), clamp(g.z, B.z0, B.z1));
  if (
    session.selectedPet.activity === 'bath' ||
    session.selectedPet.activity === 'eat' ||
    (session.selectedPet.busy > clock.now && session.selectedPet.script)
  ) {
    return false;
  }
  showTapRing(c);
  performSpotAction(session.selectedPet, 'goTo', {
    x: c[0],
    z: c[1],
  });
  return true;
});

export function drawSpotMenu() {
  const s = taps.openSpot;
  const k = session.selectedPet.model.cat ? 1 : 0;
  return [
    ...s.a
      .filter((a) => a[1] === 2 || a[1] === k)
      .map(([n, , f]) =>
        createElement('button', n, () => {
          taps.openSpot = null;
          f(s);
          drawTray();
        }),
      ),
    createElement('button', 'Back', () => {
      taps.openSpot = null;
      sound.pop();
      drawTray();
    }),
  ];
}
/* tap another pet to pick them; tap someone else's dog to choose a hello */

export /* tap another pet to pick them; tap someone else's dog to choose a hello */
const tapPet = extensible(function (other) {
  if (
    !other ||
    other === session.selectedPet ||
    session.mode !== 'play' ||
    session.tool !== 'pet' ||
    session.gameButtons ||
    session.isPartyOn
  ) {
    return false;
  }
  if (!other.isVisitor) {
    selectPet(other);
    say('Hello, ' + other.data.name + '!');
    return true;
  }
  const act = (n, k) => [
    n,
    2,
    () => {
      for (const s of [...scripts]) {
        if (s.ps.includes(session.selectedPet) || s.ps.includes(other)) {
          finishScript(s);
        }
      }
      sound.pop();
      startMeeting(k, session.selectedPet, other);
    },
  ];
  taps.openSpot = {
    n: other.data.name,
    a: [
      act('Say hello', 'hello'),
      act('Play chase', 'chase'),
      act('Play-fight', 'tussle'),
      act('Share a toy', 'tug'),
    ],
  };
  sound.pop();
  drawTray();
  say(other.data.name + ' would love to meet ' + session.selectedPet.data.name + '.');
  return true;
});
/* little rings that show where you sent them, and glints on things you can tap */

export /* little rings that show where you sent them, and glints on things you can tap */
let tapRing = null;

export let tapRingTimer = 0;
export const glints = [];
export let glintTimer = 0;

export function showTapRing(c) {
  if (!tapRing) {
    tapRing = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.21, 32),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        depthWrite: false,
      }),
    );
    tapRing.rotation.x = -Math.PI / 2;
    scene.add(tapRing);
  }
  tapRing.position.set(c[0], 0.035, c[1]);
  tapRingTimer = 1;
}

export function updateTapMarks(dt) {
  if (tapRing) {
    tapRingTimer -= dt * 1.1;
    tapRing.visible = tapRingTimer > 0;
    if (tapRingTimer > 0) {
      tapRing.scale.setScalar(1 + (1 - tapRingTimer) * 0.9);
      tapRing.material.opacity = tapRingTimer * 0.85;
    }
  }
  const on =
    session.mode === 'play' &&
    session.menu === 'explore' &&
    !session.gameButtons &&
    !session.openGame &&
    session.selectedPet &&
    !taps.openSpot &&
    !taps.openItem;
  if ((glintTimer -= dt) < 0) {
    glintTimer = 0.7;
    const P = !on
      ? []
      : session.place === 'yard'
        ? currentSpots()
            .filter((s) => !s.sea && s.z > -4.2 && s.x > walkableBounds().x0 - 0.6)
            .map((s) => [s.x, (s.h[0][1] || 0) + s.h[0][3] * 0.9 + 0.12, s.z + 0.35])
        : roomState.items
            .filter(
              (i) =>
                !i.F.flat &&
                i.k !== 'wardrobe' &&
                (i.F.use || (ACTIONS_BY_ITEM[i.k] && ACTIONS_BY_ITEM[i.k].length)),
            )
            .map((i) => [i.o.position.x, Math.min(1.9, (i.F.h || 0.5) + 0.45), i.o.position.z + 0.2]);
    while (glints.length < P.length) {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glintTexture(),
          depthTest: false,
          transparent: true,
        }),
      );
      m.renderOrder = 9;
      scene.add(m);
      glints.push(m);
    }
    glints.forEach((m, i) => {
      m.visible = !!P[i] && !petsHere().some((q) => Math.hypot(q.pos.x - P[i][0], q.pos.z - P[i][2]) < 0.75);
      if (P[i]) {
        m.userData.p = P[i];
      }
    });
  }
  for (const [i, m] of glints.entries()) {
    if (m.visible) {
      const p = m.userData.p;
      m.position.set(p[0], p[1] + Math.sin(clock.now * 2 + i) * 0.04, p[2]);
      m.scale.setScalar(0.17 + 0.02 * Math.sin(clock.now * 3 + i * 1.3));
    }
  }
}

export let glintTextureCache = null;

export function glintTexture() {
  return (
    glintTextureCache ||
    (glintTextureCache = canvasTexture(64, 64, (x) => {
      x.fillStyle = '#fffaf0';
      x.beginPath();
      x.arc(32, 32, 27, 0, 7);
      x.fill();
      x.lineWidth = 5;
      x.strokeStyle = '#c9581c';
      x.stroke();
      x.fillStyle = '#c9581c';
      x.beginPath();
      x.ellipse(32, 39, 10, 8, 0, 0, 7);
      x.fill();
      for (const [a, b] of [
        [18, 29],
        [27, 20],
        [37, 20],
        [46, 29],
      ]) {
        x.beginPath();
        x.arc(a, b, 4.6, 0, 7);
        x.fill();
      }
    }))
  );
}
/* with a mouse, show what is under the pointer */

export /* with a mouse, show what is under the pointer */
let tipTimer = 0;

export function hoverTip(e) {
  if (
    e.pointerType !== 'mouse' ||
    pointer.isDown ||
    session.mode !== 'play' ||
    session.openGame ||
    session.tool !== 'pet' ||
    session.gameButtons
  ) {
    byId('tip').hidden = true;
    canvas.style.cursor = '';
    return;
  }
  const n = performance.now();
  if (n - tipTimer < 90) {
    return;
  }
  tipTimer = n;
  const h = pickPet();
  let t = '';
  if (h) {
    t = h.pet === session.selectedPet ? '' : h.pet.data.name;
  } else {
    const L = [pickBowl(), pickItemAt(), pickSpot()].filter(Boolean).sort((a, b) => a.d - b.d)[0];
    t = !L ? '' : L.it ? L.it.F.n : L.s ? L.s.n : L.kind === 'water' ? 'Water' : 'Food';
  }
  const T = byId('tip');
  T.hidden = !t;
  canvas.style.cursor = t ? 'pointer' : h ? 'grab' : '';
  if (t) {
    T.textContent = t;
    T.style.left = Math.min(innerWidth - 120, e.clientX + 14) + 'px';
    T.style.top = e.clientY + 16 + 'px';
  }
}
