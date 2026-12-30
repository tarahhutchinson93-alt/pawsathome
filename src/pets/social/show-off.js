import { sound } from '../../audio/sound-effects.js';
import { pick, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, approach, setStatus } from '../behavior/furniture-use.js';
import { midpoint } from './together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

export function* showOff(petA, petB) {
  const L = session.place === 'yard' ? [] : roomState.items.filter((i) => !i.F.flat && !i.busy);
  const it = L.length ? pick(L) : null;
  const e = it ? approach(it) : freeCell(randomBetween(3, -3), randomBetween(1, -1.4));
  holdPose(petB, 'sit', null, petA.headPos());
  holdPose(petA, 'snoop', angleTo(petA, petB.pos), petB.headPos());
  petA.open(0.2);
  sound.voice(petA);
  yield seconds(1);
  setStatus(petA, 'has found something');
  walkTo(petA, e[0], e[1], false, petA.model.cat ? null : 'sniff');
  yield seconds(0.7);
  const q = freeCell(e[0] + (e[0] > 0 ? -0.75 : 0.75), e[1] + 0.15);
  walkTo(petB, q[0], q[1]);
  yield untilStill(petA, petB);
  const T = {
    x: it ? it.o.position.x : e[0],
    z: it ? it.o.position.z : e[1] - 1,
  };
  for (const p of [petA, petB]) {
    holdPose(p, 'sniff', angleTo(p, T));
  }
  yield seconds(1.4);
  petA.look = petB.headPos();
  petA.headTiltTimer = petB.headTiltTimer = 1.3;
  petA.headTiltAngle = 0.35;
  petB.headTiltAngle = -0.35;
  holdPose(petA, 'sit');
  holdPose(petB, 'sit');
  emitParticles('q', midpoint(petA, petB), 2);
  yield seconds(1.6);
  changeNeed(petA, 'joy', 4);
  changeNeed(petB, 'joy', 5);
  return (
    petA.data.name +
    ' had to show ' +
    petB.data.name +
    (it ? ' the ' + it.F.n.toLowerCase() + '.' : ' this exact patch of ground.')
  );
}
