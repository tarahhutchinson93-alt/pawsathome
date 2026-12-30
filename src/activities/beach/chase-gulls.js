import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTowardCamera, gatherFamily } from '../../outings/beach.js';
import { OUTINGS } from '../../outings/destinations.js';
import { chatter, setStatus } from '../../pets/behavior/furniture-use.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export function* chaseGulls(pet) {
  const G = OUTINGS.beach.gl;
  const C = session.isMuted ? [] : gatherFamily(pet, 2);
  const all = [pet, ...C.map((c) => c.q)];
  try {
    setStatus(pet, 'chasing gulls');
    all.forEach((q, i) => walkTo(q, 2.7 + i * 0.6, -0.2 + i * 0.6, false));
    yield untilStill(...all);
    for (const q of all) {
      holdPose(q, q.model.cat ? 'crouch' : 'bow', -1.4, vec3(-1, 0.2, -1.8));
      q.wiggleTimer = 0.8;
    }
    yield seconds(1.2);
    if (pet.model.cat) {
      chatter(pet);
    } else {
      pet.open(0.3);
      sound.voice(pet);
    }
    for (let r = 0; r < 2; r++) {
      all.forEach((q, i) => {
        const s = freeCell((r ? 2.6 : -3.6) + i * 0.5, -1.6 + i * 0.5);
        walkTo(q, s[0], s[1], true);
      });
      yield untilStill(...all);
      for (const other of all) {
        holdPose(other, other.model.cat ? 'sit' : 'stand', null, vec3(-0.6, 2, -3));
        other.headTiltTimer = 0.8;
        other.headTiltAngle = 0.3;
      }
      yield seconds(0.9);
      for (const b of G) {
        if (b.up < 2.2) {
          b.up = 5;
        }
      }
    }
    all.forEach((other) => {
      holdPose(other, 'sit', angleTowardCamera(other), vec3(-0.6, 2, -3));
      other.delight = 0.6;
    });
    changeNeed(pet, 'joy', 10);
    changeNeed(pet, 'energy', -5);
    earnCoins(REWARDS.chaseGulls.coins, 'gullz', REWARDS.chaseGulls.cooldownSeconds);
    say(
      'Every gull is up in the air, and ' +
        (C.length ? 'everybody is' : pet.data.name + ' is') +
        ' extremely proud.',
    );
    yield seconds(2.2);
  } finally {
    releaseCrew(C);
  }
}
