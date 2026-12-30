import { coinText } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, lerp, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera, gatherFamily, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { OUTINGS } from '../../outings/destinations.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { changeBond, releaseCrew } from '../../pets/social/park-regulars.js';
import { bondKey, noseReach } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export /* keep the ball up */
function* playBeachBall(pet) {
  const O = OUTINGS.beach;
  const o = O.bb;
  const h0 = o.position.clone();
  const C = gatherFamily(pet, 3);
  const all = [pet, ...C.map((c) => c.q)];
  const n = all.length;
  const at =
    n === 1
      ? [[0, 1]]
      : n === 2
        ? [
            [-1.35, 1],
            [1.35, 1],
          ]
        : n === 3
          ? [
              [-1.6, 1.2],
              [1.6, 1.2],
              [0, -0.7],
            ]
          : [
              [-1.8, 1.1],
              [1.8, 1.1],
              [0.95, -0.8],
              [-0.95, -0.8],
            ];
  let hits = 0;
  let drops = 0;
  let tap = 0;
  const best = savedGame.bb | 0;
  try {
    frameActivity(pet, () => [0, 0.75, 0.35, n > 2 ? 5 : 4.2, 5, 0.36, 0]);
    all.forEach((q, i) => {
      const s = freeCell(...at[i]);
      walkTo(q, s[0], s[1], true);
      setStatus(q, 'playing beach ball');
    });
    yield untilStill(...all);
    all.forEach((q) =>
      holdPose(
        q,
        q.model.cat ? 'sit' : 'bow',
        angleTo(q, {
          x: 0,
          z: 0.4,
        }),
        vec3(0, 1, 0.4),
      ),
    );
    say(
      n > 1
        ? 'Keep it off the sand! Tap Boop! when the ball reaches ' + pet.data.name + '.'
        : 'Tap Boop! when the ball comes down.',
    );
    showGameButtons([
      [
        'Boop!',
        () => {
          tap = clock.now;
        },
      ],
    ]);
    yield seconds(1.5);
    let from = n > 1 ? 1 : 0;
    let to = 0;
    const hd = (other) =>
      vec3(
        other.pos.x + Math.sin(other.yaw) * noseReach(other) * 0.8,
        other.model.H * other.root.scale.x * 1.5 + 0.2,
        other.pos.z + Math.cos(other.yaw) * noseReach(other) * 0.8,
      );
    let a = n > 1 ? hd(all[from]) : vec3(0, 2.6, 0.4);
    while (drops < 3 && hits < 40) {
      const other = all[to];
      const b = hd(other);
      const T = Math.max(0.72, 1.25 - hits * 0.017);
      tap = 0;
      let ok = to !== 0;
      other.look = o.position;
      for (let t = 0; t < T + 0.2; t += clock.frameSeconds) {
        const k = t / T;
        o.position.set(
          lerp(a.x, b.x, k),
          lerp(a.y, b.y, k) +
            Math.sin(Math.min(1, k) * Math.PI) * (1 + 0.25 * Math.abs(a.x - b.x)) -
            (k > 1 ? (k - 1) * 2.4 : 0),
          lerp(a.z, b.z, k),
        );
        o.rotation.x += clock.frameSeconds * 4;
        o.rotation.z += clock.frameSeconds * 2;
        for (const z of all) {
          z.look = o.position;
        }
        if (to === 0 && tap) {
          const e = Math.abs(t - T);
          if (e < 0.24) {
            ok = true;
            if (e < 0.09) {
              emitParticles('star', b, 3);
            }
          }
          tap = 0;
          if (ok && t >= T - 0.05) {
            break;
          }
        }
        if (ok && t >= T) {
          break;
        }
        yield seconds(0);
      }
      if (ok) {
        hits++;
        other.hop(0.15);
        holdPose(other, other.model.cat ? 'five' : 'reach', null, o.position);
        other.open(0.2);
        sound.tone(300 + hits * 14, 420 + hits * 14, 0.09, 'triangle', 0.16);
        a = b;
        from = to;
        if (n > 1) {
          do {
            to = (Math.random() * n) | 0;
          } while (to === from);
        } else {
          to = 0;
          a = b;
        }
        if (hits % 10 === 0) {
          say(hits + ' in a row across the team!');
          sound.coin();
        }
        setTimeout(() => {
          if ((other.script && other !== pet) || pet.script) {
            holdPose(other, other.model.cat ? 'sit' : 'stand', null, o.position);
          }
        }, 260);
      } else {
        drops++;
        for (let t = 0; t < 0.8; t += clock.frameSeconds) {
          o.position.y = Math.max(0.2, o.position.y - clock.frameSeconds * 2.4);
          o.position.x += clock.frameSeconds * 0.5;
          yield seconds(0);
        }
        sound.tone(180, 110, 0.12, 'triangle', 0.14);
        emitParticles('dirt', o.position, 3, {
          z: 0.08,
          g: 3,
        });
        pet.headTiltTimer = 1;
        pet.headTiltAngle = 0.35;
        if (drops < 3) {
          say('Plop. ' + (3 - drops) + (drops === 2 ? ' chance' : ' chances') + ' left.');
          walkTo(pet, pet.pos.x, pet.pos.z);
          yield seconds(0.9);
          a = n > 1 ? hd(all[1]) : vec3(0, 2.6, 0.4);
          from = n > 1 ? 1 : 0;
          to = 0;
        }
      }
    }
    hideGameButtons();
    const pay = clamp(1 + Math.floor(hits / 4), 1, 8);
    earnCoins(pay, 'bball', REWARDS.playBeachBall.cooldownSeconds);
    if (hits > best) {
      savedGame.bb = hits;
      sound.yay();
    }
    all.forEach((other) => {
      holdPose(other, 'sit', angleTowardCamera(other), camera3d.position);
      other.delight = 0.7;
    });
    for (const c of C) {
      savedGame.bond[bondKey(pet, c.q)] = changeBond(pet, c.q) + 0.4;
    }
    changeNeed(pet, 'joy', 8);
    say(
      hits +
        ' boops' +
        (hits > best ? ', a new record!' : '. Best so far: ' + best + '.') +
        ' ' +
        coinText(pay) +
        ' earned.',
    );
    saveGame();
    yield seconds(2.4);
  } finally {
    hideGameButtons();
    o.position.copy(h0);
    releaseCrew(C);
  }
}
