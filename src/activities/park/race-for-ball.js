import { sound } from '../../audio/sound-effects.js';
import { chancePerFrame, clamp, lerp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { HALF_PI, PI, seconds } from '../../core/units.js';
import { emitParticles, particleMaterials } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { sphere } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { OUTINGS } from '../../outings/destinations.js';
import { mouthAt, setStatus } from '../../pets/behavior/furniture-use.js';
import {
  changeBond,
  distanceBetween,
  gatherCrew,
  releaseCrew,
  runToward,
  setPlaySpeed,
} from '../../pets/social/park-regulars.js';
import { bondKey, noseReach } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* ball machine: wait for the pop */
function* raceForBall(pet) {
  const C = gatherCrew(pet, 3);
  const lv = (savedGame.ln = savedGame.ln | 0);
  const M = OUTINGS.park.gun;
  const X0 = -3.2;
  const all = [pet, ...C.map((c) => c.q)];
  const ln = [1.55, 0.75, -0.05, -0.85];
  const o = sphere(0.075, fabric('#cfe04a'), 0, 0, 0, 1, 1, 1, 14);
  o.castShadow = true;
  o.visible = false;
  scene.add(o);
  let wins = 0;
  let go = 0;
  setStatus(pet, 'racing for the ball');
  C.forEach((c) => setStatus(c.q, 'racing for the ball'));
  const line = function* () {
    all.forEach((q, i) => walkTo(q, X0 - 0.0, ln[i], true));
    yield untilStill(...all);
    all.forEach((q) => holdPose(q, q.model.cat ? 'crouch' : 'bow', HALF_PI, vec3(3, 0.4, 0)));
  };
  try {
    for (let r = 0; r < 4; r++) {
      yield* line();
      say(r ? 'Round ' + (r + 1) + ' of 4. Wait for the pop…' : 'Wait for the pop, then tap Go!');
      go = 0;
      session.gameButtons = [
        [
          'Go!',
          () => {
            go = 1;
          },
        ],
      ];
      drawTray();
      const T = randomBetween(2.6, 0.9);
      let early = 0;
      for (let t = 0; t < T; t += clock.frameSeconds) {
        M.position.y = Math.sin(t * 40) * 0.004;
        all.forEach((q) => {
          if (chancePerFrame(0.04)) {
            q.wiggleTimer = 0.4;
          }
        });
        if (go) {
          early = 1;
          break;
        }
        yield seconds(0);
      }
      M.position.y = 0;
      if (early) {
        go = 0;
        pet.hop(0.2);
        walkTo(pet, X0 + 1.1, ln[0], true);
        sound.tone(240, 150, 0.18, 'triangle', 0.12);
        say('Too soon! ' + pet.data.name + ' jumped the start.');
        yield seconds(0.9);
      }
      const tx = randomBetween(7, 2.2);
      const tz = randomBetween(1.6, -1.3);
      const q0 = M.position.clone().add(vec3(0.45, 0.55, 0));
      const tf = 0.95;
      const tr = 0.8;
      sound.tone(120, 60, 0.12, 'square', 0.2);
      sound.pop();
      emitParticles('smoke' in particleMaterials ? 'smoke' : 'dirt', q0, 5, {
        z: 0.12,
      });
      o.visible = true;
      let t = 0;
      let by = null;
      const dl = all.map((q, i) =>
        i ? Math.max(0.12, randomBetween(0.75, 0.38) - lv * 0.03) : early ? 0.9 : null,
      );
      all.forEach((q) => {
        q.rsP = null;
      });
      while (!by && t < 9) {
        t += clock.frameSeconds;
        const k = t / tf;
        if (k < 1) {
          o.position.set(lerp(q0.x, tx, k), lerp(q0.y, 0.075, k) + Math.sin(k * PI) * 1.1, lerp(q0.z, tz, k));
        } else {
          const u = clamp((t - tf) / tr, 0, 1);
          o.position.set(
            tx + 1.1 * (1 - (1 - u) ** 2),
            0.075 + Math.abs(Math.sin(u * 9)) * 0.32 * (1 - u),
            tz,
          );
        }
        o.rotation.z -= clock.frameSeconds * 7;
        if (go && dl[0] == null) {
          dl[0] = t;
          if (t < 0.35) {
            emitParticles('star', pet.headPos(), 2);
          }
        }
        for (const [i, other] of all.entries()) {
          if (dl[i] == null && t > 1.6) {
            dl[i] = t;
          }
          if (dl[i] == null || t < dl[i]) {
            continue;
          }
          const bx = k < 0.75 ? tx + 1.0 : o.position.x;
          const sp =
            ((i ? 2.45 + Math.min(lv, 8) * 0.05 : 2.62) * (other.model.cat ? 1.02 : 1)) /
            Math.sqrt(setPlaySpeed(other));
          runToward(other, clamp(bx, -10, 10.8), tz, sp, Math.sin(t * 4 + i) * 0.05);
          if (
            k > 0.92 &&
            o.position.y < 0.3 &&
            Math.hypot(
              o.position.x - other.pos.x - Math.sin(other.yaw) * noseReach(other) * 0.6,
              o.position.z - other.pos.z - Math.cos(other.yaw) * noseReach(other) * 0.6,
            ) < 0.34
          ) {
            by = other;
          }
        }
        yield seconds(0);
      }
      session.gameButtons = null;
      drawTray();
      all.forEach((other) => {
        other.forcedSpeed = 0;
      });
      by = by || pet;
      if (by === pet) {
        wins++;
        sound.coin();
        emitParticles('star', pet.headPos(), 4);
        say(
          pick([
            pet.data.name + ' got it!',
            'First to the ball! Clean pickup.',
            'Snatched right from under ' + (C[0] ? C[0].q.data.name : 'their') + '’s nose!',
          ]),
        );
      } else {
        say(
          by.data.name +
            ' got that one. ' +
            pick(['By a whisker.', 'Fair and square.', 'And won’t stop smiling.']),
        );
      }
      by.delight = 1;
      /* parade it home while the rest chase */
      const hx = X0 + 0.6;
      by.rsP = null;
      for (let s = 0; s < 4.2 && Math.hypot(by.pos.x - hx, by.pos.z - 0.4) > 0.9; s += clock.frameSeconds) {
        runToward(by, hx, 0.4, 2.4 / setPlaySpeed(by));
        for (const [i, q] of all.entries()) {
          if (q !== by) {
            const d = distanceBetween(q, by);
            runToward(
              q,
              by.pos.x - Math.sin(by.yaw) * (0.8 + i * 0.3) + Math.cos(by.yaw) * (i % 2 ? 0.45 : -0.45),
              by.pos.z - Math.cos(by.yaw) * (0.8 + i * 0.3) - Math.sin(by.yaw) * (i % 2 ? 0.45 : -0.45),
              clamp(d * 1.6, 0.4, 2.7) / setPlaySpeed(q),
            );
          }
        }
        o.position.copy(mouthAt(by));
        yield seconds(0);
      }
      all.forEach((other) => {
        other.forcedSpeed = 0;
      });
      holdPose(by, 'stand');
      o.position.copy(mouthAt(by));
      yield seconds(0.25);
      o.visible = false;
    }
    yield* line();
    earnCoins(1 + wins, 'launch');
    if (wins > 2) {
      savedGame.ln = Math.min(10, lv + 1);
      sound.yay();
    }
    holdPose(pet, 'sit', 0, camera3d.position);
    pet.delight = 0.8;
    changeNeed(pet, 'joy', 7 + wins);
    changeNeed(pet, 'energy', -8);
    C.forEach((c) => {
      holdPose(c.q, 'lie');
      savedGame.bond[bondKey(pet, c.q)] = changeBond(pet, c.q) + 0.35;
    });
    say(
      pet.data.name +
        ' won ' +
        wins +
        ' of 4. ' +
        (wins > 2 ? 'Fastest paws in the park!' : 'Everybody got a turn, which is the point.'),
    );
    saveGame();
    yield seconds(2.4);
  } finally {
    session.gameButtons = null;
    drawTray();
    scene.remove(o);
    o.geometry.dispose();
    M.position.y = 0;
    releaseCrew(C);
  }
}
