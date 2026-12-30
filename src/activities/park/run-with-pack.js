import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, clamp, pick, randomBetween } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { seniorAmount } from '../../pets/growth/life-stages.js';
import { freeSpot } from '../../pets/movement/personal-space.js';
import {
  changeBond,
  gatherCrew,
  pantFor,
  playBowTo,
  releaseCrew,
  runToward,
  setPlaySpeed,
} from '../../pets/social/park-regulars.js';
import { bondKey } from '../../pets/social/together.js';
import { savedGame } from '../../save/game-save.js';
import { finishScript, holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* the whole pack, flat out */
function* runWithPack(pet) {
  const C = gatherCrew(pet, 5).filter((c) => !c.q.model.cat || (finishScript(c.s), 0));
  const all = [pet, ...C.map((c) => c.q)];
  const B = walkableBounds();
  let md = 'big';
  let ld = pet;
  let lt = 0;
  let ph = Math.atan2(pet.pos.z / 1.7, pet.pos.x / 8);
  let done = 0;
  setStatus(pet, 'running with the pack');
  C.forEach((c) => setStatus(c.q, 'running with the pack'));
  try {
    playBowTo(pet, C[0] ? C[0].q : pet);
    yield seconds(0.8);
    C.forEach((c) => {
      holdPose(c.q, 'bow', angleTo(c.q, pet.pos), pet.headPos());
      c.q.wiggleTimer = 0.6;
    });
    for (const c of C.slice(0, 2)) {
      c.q.open(0.3);
      sound.voice(c.q);
      yield seconds(0.22);
    }
    say('Off they go! You can steer the pack.');
    session.gameButtons = [
      [
        'Circle',
        () => {
          md = 'big';
        },
      ],
      [
        'Zigzag',
        () => {
          md = 'zig';
        },
      ],
      [
        'Flop!',
        () => {
          done = 1;
        },
      ],
    ];
    drawTray();
    const base = Math.min(...all.map((q) => setPlaySpeed(q) * (seniorAmount(q.data) > 0.3 ? 1.4 : 1))) * 1.08;
    const w = [pet.pos.x, pet.pos.z];
    let zi = 1;
    let zd = 1;
    const next = () => {
      if (md === 'big') {
        ph += 0.55;
        w[0] = Math.cos(ph) * 8.6;
        w[1] = -0.15 + Math.sin(ph) * 1.75;
      } else {
        if (ld.pos.x > 8) {
          zd = -1;
        }
        if (ld.pos.x < -8) {
          zd = 1;
        }
        zi = -zi;
        w[0] = clamp(ld.pos.x + zd * 2.1, -9.6, 9.6);
        w[1] = zi * 1.35 - 0.1;
      }
      const f = freeCell(w[0], w[1]);
      w[0] = f[0];
      w[1] = f[1];
      ld.rsP = null;
    };
    next();
    for (let t = 0; t < 24 && !done; t += clock.frameSeconds) {
      lt += clock.frameSeconds;
      if (Math.hypot(w[0] - ld.pos.x, w[1] - ld.pos.z) < 0.9) {
        next();
      }
      if (lt > 5 && all.length > 1) {
        lt = 0;
        ld = ld === pet ? pick(all.slice(1)) : pet;
        ld.rsP = null;
        if (ld !== pet) {
          say(pick([ld.data.name + ' takes the lead!', 'Now ' + ld.data.name + ' is in front!']));
        }
        ph = Math.atan2(ld.pos.z / 1.7, ld.pos.x / 8.6);
        next();
      }
      runToward(ld, w[0], w[1], (2.5 * base) / setPlaySpeed(ld));
      let i = 0;
      for (const other of all) {
        if (other !== ld) {
          i++;
          const s = i % 2 ? 1 : -1;
          const bk1 = 0.55 + (i >> 1) * 0.62 + (i % 2 ? 0 : 0.3);
          const sx = ld.pos.x - Math.sin(ld.yaw) * bk1 + Math.cos(ld.yaw) * s * (0.42 + (i >> 1) * 0.12);
          const sz2 = ld.pos.z - Math.cos(ld.yaw) * bk1 - Math.sin(ld.yaw) * s * (0.42 + (i >> 1) * 0.12);
          const d = Math.hypot(sx - other.pos.x, sz2 - other.pos.z);
          runToward(
            other,
            clamp(sx, B.x0, B.x1),
            clamp(sz2, B.z0, B.z1),
            (clamp(1.5 + d * 1.5, 1, 3.2) * base) / setPlaySpeed(other),
            Math.sin(t * 2.4 + i * 2) * 0.12,
          );
          if (chancePerFrame(0.0025) && !other.leapArc) {
            other.hop(0.16);
          }
          if (chancePerFrame(0.003)) {
            sound.voice(other);
          }
        }
      }
      yield seconds(0);
    }
    session.gameButtons = null;
    drawTray();
    all.forEach((other) => {
      other.forcedSpeed = 0;
    });
    yield seconds(0.3);
    for (const [i, q] of all.entries()) {
      const f = freeSpot(q, ld.pos.x + (i - 1) * 0.9, clamp(ld.pos.z + (i % 2 ? 0.5 : -0.3), -1.6, 1.9));
      walkTo(q, f[0], f[1]);
    }
    yield untilStill(...all);
    for (const other of all) {
      holdPose(
        other,
        other.model.cat ? 'loaf' : pick(['lie', 'sploot', 'lie']),
        randomBetween(0.7, -0.7),
        null,
      );
      if (!other.model.cat && chance(0.3)) {
        other.sideRollAngle = 1.45;
      }
      yield seconds(0.18);
    }
    say('Flop! Nobody moves for a minute.');
    for (let t = 0; t < 3.4; t += clock.frameSeconds) {
      all.forEach(pantFor);
      yield seconds(0);
    }
    for (const c of C) {
      savedGame.bond[bondKey(pet, c.q)] = changeBond(pet, c.q) + 0.4;
    }
    changeNeed(pet, 'joy', 12);
    changeNeed(pet, 'energy', -10);
    earnCoins(REWARDS.runWithPack.coins, 'pack', REWARDS.runWithPack.cooldownSeconds);
    yield seconds(0.6);
  } finally {
    session.gameButtons = null;
    drawTray();
    releaseCrew(C);
  }
}
