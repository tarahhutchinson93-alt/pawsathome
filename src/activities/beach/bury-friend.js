import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { lerp, randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { gatherFamily } from '../../outings/beach.js';
import { OUTINGS } from '../../outings/destinations.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { changeBond, distanceBetween, releaseCrew } from '../../pets/social/park-regulars.js';
import { bondKey, midpoint } from '../../pets/social/together.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export /* bury a friend */
function* buryFriend(pet) {
  const O = OUTINGS.beach;
  const h = O.hp;
  const C = gatherFamily(pet, 1);
  const b = C[0] && C[0].q;
  if (!b) {
    say('This one needs a friend to bury. Bring another pet next time!');
    yield seconds(1.5);
    releaseCrew(C);
    return;
  }
  try {
    frameActivity(pet, () => [
      (pet.pos.x + b.pos.x) / 2,
      0.35,
      (pet.pos.z + b.pos.z) / 2,
      Math.max(2.9, Math.abs(pet.pos.x - b.pos.x) + 1.7),
      3.8,
      0.42,
      0,
    ]);
    const c = freeCell(0, 1);
    walkTo(b, c[0], c[1]);
    for (let i = 0; i < 3; i++) {
      const s = i % 2 ? -1 : 1;
      const q = freeCell(c[0] + 1.2 * s, c[1] + 0.15);
      walkTo(pet, q[0], q[1], true);
      yield untilStill(pet, b);
      if (distanceBetween(pet, b) < 2) {
        break;
      }
    }
    holdPose(b, b.model.cat ? 'loaf' : 'lie', 0.25, camera3d.position);
    setStatus(b, 'being buried');
    setStatus(pet, 'burying a friend');
    const s = b.root.scale.x * b.model.L * 1.9;
    h.position.set(
      b.pos.x - Math.sin(0.25) * b.model.L * b.root.scale.x * (b.model.cat ? -0.12 : -0.08),
      0,
      b.pos.z - Math.cos(0.25) * b.model.L * b.root.scale.x * (b.model.cat ? -0.12 : -0.08),
    );
    h.rotation.y = 0.25;
    h.visible = true;
    h.scale.set(0.1, 0.05, 0.1);
    say(b.data.name + ' has agreed to this.');
    yield seconds(0.8);
    for (let i = 0; i < 14; i++) {
      const k = (i + 1) / 14;
      holdPose(pet, 'dig', angleTo(pet, b.pos) + Math.PI);
      emitParticles('dirt', vec3(lerp(pet.pos.x, h.position.x, 0.5), 0.3, h.position.z), 3, {
        z: 0.1,
        g: 4,
        vy: 1.6,
      });
      sound.tone(randomBetween(180, 130), 80, 0.05, 'triangle', 0.05);
      for (let t = 0; t < 0.3; t += clock.frameSeconds) {
        h.scale.set(
          s * 0.9 * k,
          b.model.H * b.root.scale.x * (b.model.cat ? 2.5 : 2.15) * k,
          s * (b.model.cat ? 1.12 : 1.4) * k,
        );
        yield seconds(0);
      }
      if (i % 4 === 2) {
        b.headTiltTimer = 0.8;
        b.headTiltAngle = i % 8 ? 0.3 : -0.3;
      }
    }
    holdPose(pet, 'sit', angleTo(pet, b.pos), b.headPos());
    if (b.slowBlink) {
      b.slowBlink();
    }
    say('Only a head left. Very dignified.');
    yield seconds(2.6);
    b.wiggleTimer = 1;
    yield seconds(0.9);
    b.hop(0.3);
    emitParticles('dirt', vec3(h.position.x, 0.3, h.position.z), 16, {
      z: 0.13,
      g: 4,
      vy: 2.6,
      sp: 2,
    });
    sound.pop();
    h.visible = false;
    holdPose(b, 'stand');
    yield seconds(0.4);
    b.shake = 0.9;
    pet.hop(0.12);
    yield seconds(1);
    pet.shake2 = 0.5;
    for (const other of [pet, b]) {
      other.delight = 0.7;
    }
    emitParticles('heart', midpoint(pet, b), 4);
    savedGame.bond[bondKey(pet, b)] = changeBond(pet, b) + 1;
    changeNeed(pet, 'joy', 10);
    changeNeed(b, 'joy', 8);
    changeNeed(b, 'clean', -8);
    earnCoins(REWARDS.buryFriend.coins, 'bury', REWARDS.buryFriend.cooldownSeconds);
    say('Surprise! ' + b.data.name + ' burst out, and now ' + pet.data.name + ' has sand everywhere too.');
    yield seconds(2.2);
  } finally {
    h.visible = false;
    releaseCrew(C);
  }
}
