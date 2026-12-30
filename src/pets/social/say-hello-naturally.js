import { sound } from '../../audio/sound-effects.js';
import { chance, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo } from '../behavior/furniture-use.js';
import { approachPolitely, bondPoints, directionTo } from './meetings.js';
import { midpoint } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* sayHelloNaturally(petA, petB) {
  const n = bondPoints(petA, petB);
  const A = petA.data.name;
  const B = petB.data.name;
  const cc = petA.model.cat && petB.model.cat;
  const dd = !petA.model.cat && !petB.model.cat;
  yield* approachPolitely(petA, petB, 0.03);
  if (dd) {
    holdPose(petA, 'snoop');
    holdPose(petB, 'snoop');
    petA.wag = petB.wag = 0.8;
    yield seconds(1.1); // nose first, then the other end, as dogs do
    const k = directionTo(petA, petB);
    const s = 0.4;
    holdPose(petA, 'snoop');
    petA.nudge(petA.pos.x + k[0] * 0.5 + k[1] * s, petA.pos.z + k[1] * 0.5 - k[0] * s, 0.7);
    yield seconds(0.75);
    petA.nudge(petB.pos.x + k[0] * 0.18 + k[1] * s, petB.pos.z + k[1] * 0.18 - k[0] * s, 0.5);
    petA.wantYaw = Math.atan2(k[0], k[1]) - 0.42;
    petB.wantYaw = Math.atan2(-k[0], -k[1]) - 0.42;
    yield seconds(0.7);
    for (let i = 0; i < 5; i++) {
      holdPose(petA, 'sniff');
      holdPose(petB, 'snoop');
      petA.wag = petB.wag = 0.8;
      yield seconds(0.38);
    }
    petA.wantYaw += 1.2;
    yield seconds(0.4);
    holdPose(petA, 'bow', Math.atan2(petB.pos.x - petA.pos.x, petB.pos.z - petA.pos.z));
    petA.delight = 0.5;
    petA.open();
    sound.voice(petA);
    emitParticles('heart', midpoint(petA, petB), 2);
    yield seconds(0.8);
    holdPose(petB, 'bow', Math.atan2(petA.pos.x - petB.pos.x, petA.pos.z - petB.pos.z));
    yield seconds(1);
    return A + ' and ' + B + ' had a good sniff at both ends. Friends.';
  }
  if (cc) {
    holdPose(petA, 'boop');
    holdPose(petB, 'boop');
    yield seconds(0.9);
    if (n < 2 && chance(0.45)) {
      holdPose(petB, 'arch');
      petB.open(0.6);
      sound.tone(700, 500, 0.35, 'sawtooth', 0.05, 0, [4200, 5200, 4200]);
      yield seconds(0.8);
      petA.wantYaw += 2.5;
      holdPose(petA, 'crouch');
      const k = directionTo(petB, petA);
      const t = freeCell(petA.pos.x + k[0] * 0.9, petA.pos.z + k[1] * 0.9);
      walkTo(petA, t[0], t[1]);
      yield untilStill(petA);
      holdPose(petA, 'loaf');
      holdPose(petB, 'groom');
      yield seconds(2);
      return A + ' and ' + B + ' are still working out who’s in charge.';
    }
    for (let i = 0; i < 2; i++) {
      petA.headTiltTimer = 0.6;
      petA.headTiltAngle = 0.42;
      petB.headTiltTimer = 0.6;
      petB.headTiltAngle = -0.42;
      holdPose(petA, 'snoop');
      holdPose(petB, 'snoop');
      sound.purr();
      yield seconds(0.8);
    }
    emitParticles('heart', midpoint(petA, petB), 3);
    const k = directionTo(petA, petB);
    petA.nudge(petB.pos.x + k[1] * 0.36, petB.pos.z - k[0] * 0.36, 1);
    yield seconds(1.1);
    holdPose(petA, 'sit');
    holdPose(petB, 'sit');
    yield seconds(1.2);
    return A + ' and ' + B + ' bumped heads. That’s cat for “I like you”.';
  }
  const c = petA.model.cat ? petA : petB;
  const d = c === petA ? petB : petA;
  holdPose(d, 'snoop');
  d.wag = 0.8;
  yield seconds(0.8);
  if (n < 3) {
    holdPose(c, 'arch', c.yaw + 0.7, d.headPos());
    c.open(0.6);
    sound.tone(700, 500, 0.4, 'sawtooth', 0.05, 0, [4200, 5200, 4200]);
    yield seconds(0.9);
    holdPose(d, 'bow');
    d.look = c.headPos();
    yield seconds(0.9);
    holdPose(c, 'five', angleTo(c, d.pos), d.headPos());
    yield seconds(0.35);
    sound.pop();
    const k = directionTo(c, d);
    const t = freeCell(d.pos.x + k[0] * 0.6, d.pos.z + k[1] * 0.6);
    d.headTiltTimer = 1;
    d.headTiltAngle = 0.3;
    walkTo(d, t[0], t[1]);
    yield untilStill(d);
    holdPose(d, 'lie', angleTo(d, c.pos), c.headPos());
    yield seconds(1.2);
    holdPose(c, 'sit', null, d.headPos());
    yield seconds(1.4);
    return c.data.name + ' set some ground rules. ' + d.data.name + ' lay down to be polite.';
  }
  holdPose(d, 'sit', null, c.headPos());
  c.delight = 0.5;
  for (const s of [1, -1]) {
    const k = directionTo(c, d);
    c.nudge(d.pos.x - k[0] * 0.1 + k[1] * 0.4 * s, d.pos.z - k[1] * 0.1 - k[0] * 0.4 * s, 0.9);
    c.wantYaw = Math.atan2(k[0], k[1]);
    d.headTiltTimer = 0.8;
    d.headTiltAngle = 0.25 * s;
    holdPose(c, 'snoop');
    sound.purr();
    yield seconds(1);
  }
  emitParticles('heart', d.headPos(), 3);
  d.delight = 0.8;
  holdPose(c, 'sit');
  yield seconds(1.2);
  return c.data.name + ' wound round ' + d.data.name + '’s legs, purring.';
}
