import { sound } from '../../audio/sound-effects.js';
import { randomBetween, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { changeNeed } from '../../game/session.js';
import { setStatus } from './furniture-use.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* postOnFurniture(p, it) {
  const [x, z] = localPoint(it.o, 0, 0.55);
  walkTo(p, x, z);
  yield untilStill(p);
  const yw = it.o.rotation.y + Math.PI;
  if (!p.model.cat) {
    holdPose(p, 'sniff', yw);
    yield seconds(2.2);
    return;
  }
  setStatus(p, 'sharpening claws');
  holdPose(p, 'stretch', yw);
  yield seconds(0.9);
  holdPose(p, 'claw', yw, vec3(it.o.position.x, 1.1, it.o.position.z));
  for (let i = 0; i < 14; i++) {
    sound.tone(randomBetween(420, 300), 160, 0.07, 'sawtooth', 0.035, 0, [1800, 1400, 900]);
    it.o.rotation.z = (i % 2 ? 1 : -1) * 0.012;
    yield seconds(0.23);
  }
  it.o.rotation.z = 0;
  changeNeed(p, 'joy', 6);
  holdPose(p, 'stretch');
  yield seconds(1.2);
}
