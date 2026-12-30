import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, pick, randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera, gatherFamily } from '../../outings/beach.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { changeBond, releaseCrew } from '../../pets/social/park-regulars.js';
import { bondKey } from '../../pets/social/together.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export /* everybody in */
function* chargeIntoSea(pet) {
  const C = gatherFamily(pet, 6);
  const all = [pet, ...C.map((c) => c.q)];
  const D = all.filter((q) => !q.model.cat);
  const K = all.filter((q) => q.model.cat);
  try {
    frameActivity(pet, () => [0, 0.35, -1.7, 6.4, 5.4, 0.42, 0]);
    all.forEach((q, i) => {
      const s = freeCell(-2.2 + i * (4.4 / Math.max(1, all.length - 1 || 1)), 1.2);
      walkTo(q, s[0], s[1], true);
      setStatus(q, 'on a beach day');
    });
    yield untilStill(...all);
    all.forEach((q) => holdPose(q, q.model.cat ? 'sit' : 'bow', Math.PI));
    say('Ready… steady…');
    yield seconds(1.2);
    pet.open(0.4);
    if (!pet.model.cat) {
      sound.voice(pet);
    }
    D.forEach((q) => walkTo(q, q.pos.x, -2.25, true));
    K.forEach((q) => walkTo(q, q.pos.x, -1.2));
    yield untilStill(...all);
    const X = D.map((q) => q.pos.x);
    D.forEach((other) => {
      other.free = true;
      other.isSolid = 1;
    });
    for (let t = 0; t < 9; t += clock.frameSeconds) {
      D.forEach((other, i) => {
        const k = smoothstep(0, 0.8, t) * (1 - smoothstep(8, 9, t));
        const a = t * 1.6 + i * 2.1;
        const x = X[i] + Math.sin(a) * 0.42 * k;
        const z = -2.25 - (1.05 + Math.cos(a * 0.8) * 0.35) * k;
        const dx = x - other.pos.x;
        const dz = z - other.pos.z;
        other.activity = 'do';
        other.pose = Math.sin(a * 2) > 0.75 ? 'bow' : 'stand';
        other.pos.x = x;
        other.pos.z = z;
        if (!other.leapArc) {
          other.pos.y = -0.05 * k;
        }
        if (Math.hypot(dx, dz) > 0.004) {
          other.wantYaw = Math.atan2(dx, dz);
        }
        other.v = 0.9;
        if (chancePerFrame(0.09)) {
          emitParticles('drop', vec3(x, 0.15, z), 3, {
            z: 0.1,
            g: 4,
            vy: 1.9,
          });
        }
        if (chancePerFrame(0.012)) {
          other.hop(0.15);
          sound.splash();
        }
        if (chancePerFrame(0.006)) {
          other.open(0.3);
          sound.voice(other);
        }
      });
      for (const q of K) {
        q.look = pet === q ? vec3(0, 0.3, -3) : pet.headPos();
        if (chancePerFrame(0.004)) {
          q.tw = 0.3;
          q.shake2 = 0.3;
        }
      }
      yield seconds(0);
    }
    D.forEach((other) => {
      other.v = 0;
      other.pos.y = 0;
      other.free = false;
      other.isSolid = 0;
    });
    all.forEach((q) => {
      const s = freeCell(q.pos.x, 0.4 + randomBetween(0.5, 0));
      walkTo(q, s[0], s[1], true);
    });
    yield untilStill(...all);
    for (const q of D) {
      q.shake = 1;
      holdPose(q, 'stand');
      yield seconds(0.12);
    }
    sound.splash();
    yield seconds(1.1);
    for (const other of all) {
      holdPose(
        other,
        pick(other.model.cat ? ['loaf', 'sit', 'groom'] : ['lie', 'sit', 'sploot']),
        angleTowardCamera(other),
        null,
      );
      other.delight = 0.5;
    }
    for (const c of C) {
      savedGame.bond[bondKey(pet, c.q)] = changeBond(pet, c.q) + 0.5;
    }
    for (const q of all) {
      changeNeed(q, 'joy', 10);
    }
    earnCoins(Math.min(5, 1 + C.length), 'allin', REWARDS.chargeIntoSea.cooldownSeconds);
    say(
      C.length
        ? 'Everybody in, everybody out, everybody soaked.' +
            (K.length ? ' Except ' + K[0].data.name + ', who watched.' : '')
        : pet.data.name + ' had the whole sea to share with nobody. Bring a friend next time!',
    );
    yield seconds(2.6);
  } finally {
    D.forEach((other) => {
      other.free = false;
      other.isSolid = 0;
      if (!other.leapArc) {
        other.pos.y = 0;
      }
    });
    releaseCrew(C);
  }
}
