import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { gatherFamily, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { changeBond, playBowTo, releaseCrew } from '../../pets/social/park-regulars.js';
import { bondKey, midpoint } from '../../pets/social/together.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export /* hide and seek with a friend, among the trees */
function* hideInScenery(pet) {
  const C = gatherFamily(pet, 1);
  const b = C[0] && C[0].q;
  if (!b) {
    say('Hide and seek needs two. Bring a friend!');
    yield seconds(1.5);
    releaseCrew(C);
    return;
  }
  const K = {
    woods: [
      [-3.4, -2.75, 'Log'],
      [1.6, -3.3, 'Stump'],
      [4.2, -3.3, 'Oak'],
    ],
    hike: [
      [-3.6, -2.9, 'Left'],
      [0, -3, 'Middle'],
      [3.6, -2.9, 'Right'],
    ],
    yard: [
      [-4.6, -3.2, 'Left'],
      [0.2, -3.3, 'Middle'],
      [4.5, -3.2, 'House'],
    ],
  }[session.outingKey] || [
    [-3.6, -2.6, 'Left'],
    [0, -2.7, 'Middle'],
    [3.6, -2.6, 'Right'],
  ];
  let ok = 0;
  let ch = null;
  try {
    frameActivity(pet, () => [
      (K[0][0] + K[2][0]) / 2,
      0.7,
      -1.5,
      Math.abs(K[2][0] - K[0][0]) + 1.6,
      6,
      0.3,
      0,
    ]);
    setStatus(pet, 'counting to ten');
    setStatus(b, 'hiding');
    for (let r = 0; r < 4; r++) {
      const q = freeCell(0, 1.6);
      walkTo(pet, q[0], q[1]);
      yield untilStill(pet);
      holdPose(pet, pet.model.cat ? 'loaf' : 'chin', 0, null);
      pet.isNapping = 1;
      const L = [0, 1, 2].sort(() => Math.random() - 0.5);
      const mv = 1 + Math.min(2, r);
      say(pet.data.name + ' is counting. Watch where ' + b.data.name + ' goes!');
      let last;
      for (let i = 0; i <= mv; i++) {
        last = L[i % 3];
        const s = freeCell(K[last][0], K[last][1] + 0.75);
        walkTo(b, s[0], s[1], true);
        yield untilStill(b);
        if (i < mv) {
          yield Math.max(0.05, 0.3 - r * 0.08);
        }
      } /* the last dash happens behind the scenery */
      b.free = true;
      b.leap(K[last][0], 0, K[last][1] - 0.45);
      yield () => !b.leapArc;
      b.root.visible = true;
      b.hid = 1;
      const sn = K[last];
      for (let i = 0; i < 3; i++) {
        emitParticles('leaf', vec3(K[i][0], 0.4, K[i][1]), 1, {
          z: 0.1,
          g: 1.5,
        });
      }
      pet.isNapping = 0;
      holdPose(pet, 'stand', Math.PI);
      ch = null;
      showGameButtons(
        K.map((k, i) => [
          k[2],
          () => {
            ch = i;
          },
        ]),
      );
      say('Ready or not! Where is ' + b.data.name + '?');
      for (let t = 0, g = 0; ch == null && t < 25; t += clock.frameSeconds) {
        if ((g += clock.frameSeconds) > 3) {
          g = 0;
          emitParticles('leaf', vec3(sn[0] + randomBetween(0.3, -0.3), 0.5, sn[1]), 1, {
            z: 0.09,
            g: 1.4,
          });
          sound.tone(randomBetween(500, 400), 300, 0.05, 'triangle', 0.03);
        }
        yield seconds(0);
      }
      hideGameButtons();
      if (ch == null) {
        ch = 0;
      }
      const s = freeCell(K[ch][0] + 0.3, K[ch][1] + 0.8);
      walkTo(pet, s[0], s[1], true);
      yield untilStill(pet);
      holdPose(
        pet,
        'snoop',
        angleTo(pet, {
          x: K[ch][0],
          z: K[ch][1],
        }),
      );
      yield seconds(0.5);
      b.hid = 0;
      if (ch === last) {
        ok++;
        sound.coin();
        const e = freeCell(K[last][0] - 0.6, K[last][1] + 0.8);
        b.leap(e[0], 0, e[1]);
        yield () => !b.leapArc;
        b.free = false;
        emitParticles('star', midpoint(pet, b), 5);
        playBowTo(b, pet);
        say('Found you! ' + b.data.name + ' can’t believe it.');
      } else {
        const e = freeCell(K[last][0], K[last][1] + 0.8);
        b.leap(e[0], 0, e[1]);
        yield () => !b.leapArc;
        b.free = false;
        holdPose(b, 'bow', angleTo(b, pet.pos), pet.headPos());
        b.open(0.3);
        sound.voice(b);
        pet.headTiltTimer = 1;
        pet.headTiltAngle = 0.35;
        say('Nope! ' + b.data.name + ' was over here the whole time.');
      }
      yield seconds(1.5);
    }
    earnCoins(1 + ok, 'seek3', REWARDS.hideInScenery.cooldownSeconds);
    for (const other of [pet, b]) {
      holdPose(other, 'sit', 0, camera3d.position);
      other.delight = 0.7;
      changeNeed(other, 'joy', 9);
    }
    savedGame.bond[bondKey(pet, b)] = changeBond(pet, b) + 0.8;
    if (ok === 4) {
      sound.yay();
    }
    say(pet.data.name + ' found ' + b.data.name + ' ' + ok + ' times out of 4.');
    yield seconds(2.2);
  } finally {
    hideGameButtons();
    b.hid = 0;
    b.free = false;
    pet.isNapping = 0;
    if (!b.leapArc) {
      b.pos.y = 0;
    }
    const s = freeCell(b.pos.x, Math.max(b.pos.z, -1.8));
    b.pos.x = s[0];
    b.pos.z = s[1];
    releaseCrew(C);
  }
}
