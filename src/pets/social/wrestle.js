import { sound } from '../../audio/sound-effects.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { approachPolitely, bondPoints, directionTo } from './meetings.js';
import { midpoint } from './together.js';
import { holdPose } from '../../scripting/script-runner.js';

export function* wrestle(a, b) {
  const dd = !a.model.cat && !b.model.cat;
  yield* approachPolitely(a, b, 0.06);
  holdPose(a, a.model.cat ? 'crouch' : 'bow', null, b.headPos());
  a.wiggleTimer = 0.7;
  yield seconds(0.8);
  if (!a.model.cat) {
    sound.voice(a);
  }
  for (let i = 0; i < 4; i++) {
    const [x, y] = i % 2 ? [b, a] : [a, b];
    if (x.model.cat) {
      holdPose(x, i > 1 ? 'beg' : 'five', null, y.headPos());
      yield seconds(0.3);
      sound.pop();
      y.headTiltTimer = 0.35;
      y.headTiltAngle = 0.35;
      holdPose(x, 'five');
      yield seconds(0.3);
      holdPose(y, 'crouch');
      y.wiggleTimer = 0.35;
      yield seconds(0.5);
    } else {
      holdPose(x, 'reach', null, y.headPos());
      x.open(0.5);
      x.headTiltTimer = 0.5;
      x.headTiltAngle = 0.4;
      yield seconds(0.35);
      holdPose(y, dd ? 'reach' : 'crouch');
      y.open(0.5);
      y.headTiltTimer = 0.5;
      y.headTiltAngle = -0.4;
      const k = directionTo(x, y);
      y.nudge(y.pos.x + k[0] * 0.12, y.pos.z + k[1] * 0.12, 0.25);
      x.nudge(x.pos.x + k[0] * 0.12, x.pos.z + k[1] * 0.12, 0.25);
      if (chance(0.5)) {
        sound.tone(160, 120, 0.2, 'sawtooth', 0.05);
      }
      yield seconds(0.5);
    }
    emitParticles('star', midpoint(a, b, 0.6), 1);
  }
  const lo = bondPoints(a, b) % 2 ? a : b;
  const hi = lo === a ? b : a;
  holdPose(lo, 'lie');
  yield seconds(0.45);
  lo.sideRollAngle = lo.model.cat ? 1.5 : 2.75;
  holdPose(hi, 'snoop', null, lo.headPos());
  for (let i = 0; i < 4; i++) {
    lo.wiggleTimer = 0.3;
    hi.wag = 0.9;
    hi.open(0.2);
    yield seconds(0.45);
  }
  holdPose(hi, hi.model.cat ? 'sit' : 'bow');
  lo.sideRollAngle = 0;
  lo.delight = 0.7;
  yield seconds(0.9);
  holdPose(lo, 'stand');
  lo.shake2 = 0.7;
  yield seconds(0.8);
  return hi.data.name + ' won that round. ' + lo.data.name + ' rolled over to say “okay, you win”.';
}
