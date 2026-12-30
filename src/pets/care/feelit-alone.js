import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { changeNeed, say } from '../../game/session.js';
import { approach, setStatus } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

export function* feelitAlone(p) {
  const it =
    session.place === 'yard'
      ? null
      : roomState.items.find((i) => ['player', 'clock', 'piano2', 'telly'].includes(i.k));
  const q = it ? approach(it) : freeSpot(p, randomBetween(1.6, -1.6), randomBetween(1.2, -0.4));
  walkTo(p, q[0], q[1]);
  yield untilStill(p);
  setStatus(p, 'feeling the floor hum');
  holdPose(p, 'lie');
  yield seconds(0.9);
  holdPose(p, 'chin');
  for (let i = 0; i < 6; i++) {
    emitParticles('note', vec3(p.pos.x + randomBetween(0.3, -0.3), 0.05, p.pos.z + 0.3), 1, {
      z: 0.09,
    });
    yield seconds(1.1);
  }
  if (p === session.selectedPet) {
    say(p.data.name + ' listens with their chin on the floor.');
  }
  changeNeed(p, 'joy', 5);
  yield seconds(1.5);
}
