import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { OUTINGS } from '../../outings/destinations.js';
import { runSplashJets } from '../../outings/park.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { gatherCrew, releaseCrew, runToward, setPlaySpeed } from '../../pets/social/park-regulars.js';
import { noseReach } from '../../pets/social/together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { season } from '../../state/season.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* splash pad */
function* visitSplashPad(pet) {
  const O = OUTINGS.park;
  const cat = pet.model.cat;
  const C = cat ? [] : gatherCrew(pet, 2);
  const all = [pet, ...C.map((c) => c.q)];
  let i0 = -1;
  let n = 0;
  let ch = null;
  O.busyJ = 1;
  const nm = ['Left', 'Middle', 'Right'];
  try {
    walkTo(pet, 7.2, 1.7, true);
    C.forEach((c, i) => {
      const q = freeCell(6.8 - i * 0.7, 0.6 - i * 0.6);
      walkTo(c.q, q[0], q[1], true);
    });
    yield untilStill(...all);
    if (cat) {
      holdPose(pet, 'crouch', 1.2, vec3(8, 0.3, 0.6));
      say(pet.data.name + ' has been told about water.');
      yield seconds(1);
      for (let i = 0; i < 3; i++) {
        runSplashJets(0);
        holdPose(pet, 'five', angleTo(pet, O.jets[0]), vec3(O.jets[0].x, 0.4, O.jets[0].z));
        yield seconds(0.7);
        pet.hop(0.18);
        holdPose(pet, 'crouch');
        yield seconds(0.9);
      }
      holdPose(pet, 'groom');
      changeNeed(pet, 'joy', 5);
      earnCoins(REWARDS.visitSplashPad.coins, 'splashp', REWARDS.visitSplashPad.cooldownSeconds);
      say('Three taps, zero wet paws. A perfect visit.');
      yield seconds(2.6);
      return;
    }
    holdPose(pet, 'bow', 1.4);
    pet.wiggleTimer = 0.8;
    setStatus(pet, 'at the splash pad');
    C.forEach((c) => setStatus(c.q, 'at the splash pad'));
    say(
      season.isWinter
        ? 'The water is off for winter, so the pad puffs snow. Pick a jet!'
        : 'Pick a jet and see who bites it first!',
    );
    session.gameButtons = nm.map((k, i) => [
      k,
      () => {
        ch = i;
      },
    ]);
    drawTray();
    let idle1 = 0;
    for (let t = 0; t < 19; t += clock.frameSeconds) {
      idle1 += clock.frameSeconds;
      if (ch != null || idle1 > 3) {
        i0 = ch != null ? ch : (Math.random() * 5) | 0;
        ch = null;
        idle1 = 0;
        runSplashJets(i0);
        all.forEach((q) => {
          q.rsP = null;
          q.bit = 0;
        });
      }
      const j = O.jets[Math.max(0, i0)];
      for (const [i, other] of all.entries()) {
        const live = i0 >= 0 && j.v > 0;
        const a = i * 2.1 + t * 0.5;
        const tx = j.x + Math.sin(a) * noseReach(other) * 0.95;
        const tz = j.z + Math.cos(a) * noseReach(other) * 0.95;
        const d = Math.hypot(j.x - other.pos.x, j.z - other.pos.z);
        if (d > noseReach(other) * 1.25 && (live || d > 1.6)) {
          runToward(other, tx, tz, (live ? 2.3 : 1) / setPlaySpeed(other));
        } else {
          other.forcedSpeed = 0;
          holdPose(
            other,
            live ? 'reach' : i % 2 ? 'bow' : 'stand',
            angleTo(other, j),
            vec3(j.x, live ? 0.6 : 0.1, j.z),
          );
          if (live && !other.bit) {
            other.bit = 1;
            other.open(0.5);
            other.hop(0.16);
            emitParticles(season.isWinter ? 'snow' : 'drop', other.headPos(), 5, {
              z: 0.08,
              g: 4,
            });
            if (other === pet) {
              n++;
              sound.coin();
            }
          }
        }
        if (live && d < 0.9 && chancePerFrame(0.1)) {
          emitParticles(season.isWinter ? 'snow' : 'drop', other.headPos(), 1, {
            z: 0.07,
            g: 4,
          });
        }
      }
      yield seconds(0);
    }
    session.gameButtons = null;
    drawTray();
    all.forEach((other) => {
      other.forcedSpeed = 0;
    });
    walkTo(pet, 6.6, 1.5);
    C.forEach((c, i) => {
      const q = freeCell(6.1 - i * 0.8, 0.4 + i * 0.5);
      walkTo(c.q, q[0], q[1]);
    });
    yield untilStill(...all);
    for (const q of all) {
      holdPose(q, 'stand');
      q.shake = 1.1;
      yield seconds(0.25);
    }
    yield seconds(1);
    holdPose(pet, 'sit', 0, camera3d.position);
    pet.delight = 0.9;
    changeNeed(pet, 'joy', 9 + n);
    changeNeed(pet, 'clean', 10);
    changeNeed(pet, 'energy', -6);
    earnCoins(Math.max(1, Math.min(5, n)), 'splashp', REWARDS.visitSplashPadConsolation.cooldownSeconds);
    say(n + ' jets bitten. Everyone shook off at once, mostly on you.');
    yield seconds(2);
  } finally {
    O.busyJ = 0;
    session.gameButtons = null;
    drawTray();
    releaseCrew(C);
  }
}
