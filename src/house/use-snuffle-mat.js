import { sound } from '../audio/sound-effects.js';
import { lerp, randomBetween, vec3 } from '../core/helpers.js';
import { seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { changeNeed, say } from '../game/session.js';
import { isStillUsing, pointBehindItem } from './smart-furniture.js';
import { angleTo, setStatus } from '../pets/behavior/furniture-use.js';
import { holdPose, localPoint } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';

export function* useSnuffleMat(p, it) {
  const T = it.o.userData.tuft;
  yield pointBehindItem(p, it, randomBetween(0.2, -0.2), it.F.d / 2 + 0.3);
  setStatus(p, 'sniffing out treats');
  for (let i = 0; i < 7; i++) {
    const o = it.o.position;
    const q = [
      lerp(o.x, p.pos.x, 0.42) + randomBetween(0.16, -0.16),
      lerp(o.z, p.pos.z, 0.42) + randomBetween(0.16, -0.16),
    ];
    holdPose(
      p,
      i % 3 === 2 ? 'dig' : 'sniff',
      angleTo(p, {
        x: q[0],
        z: q[1],
      }),
    );
    for (let t = 0; t < 0.9; t += clock.frameSeconds) {
      for (const o of T) {
        const w = localPoint(it.o, o.position.x, o.position.z);
        if (Math.hypot(w[0] - q[0], w[1] - q[1]) < 0.22) {
          o.rotation.x += Math.sin(clock.now * 26 + o.position.x * 40) * 0.05;
        }
      }
      yield seconds(0);
    }
    if (i % 2) {
      sound.crunch();
      p.open(0.2);
      changeNeed(p, 'food', 3);
      emitParticles('star', vec3(q[0], 0.12, q[1]), 1, {
        z: 0.08,
      });
      if (i === 3 && isStillUsing(p)) {
        say('Found one! ' + p.data.name + '’s nose is never wrong.');
      }
    }
  }
  holdPose(p, 'lick', null, null);
  yield seconds(1);
  changeNeed(p, 'joy', 8);
  changeNeed(p, 'energy', -2);
}
