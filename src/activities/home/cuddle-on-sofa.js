import { activityProps } from './base-activities.js';
import { pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { bondKey } from '../../pets/social/together.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, localPoint, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* cuddleOnSofa(p, q) {
  const o = activityProps.sofa;
  const ps = q ? [p, q] : [p];
  ps.forEach((x, i) => {
    x.free = true;
    const [a, b] = localPoint(o, i ? -0.5 : 0.5, 1.05);
    walkTo(x, a, b, !x.model.cat);
  });
  yield untilStill(...ps);
  for (const [i, x] of ps.entries()) {
    const [a, b] = localPoint(o, i ? -0.5 : 0.5, 0.16);
    x.leap(a, 0.76, b);
    yield seconds(0.25);
  }
  yield untilStill(...ps);
  ps.forEach((x) => {
    holdPose(x, 'sit', 0.5, camera3d.position);
    x.delight = 0.6;
  });
  say(
    q
      ? p.data.name + ' and ' + q.data.name + ' are sharing the sofa.'
      : p.data.name + ' is on the sofa. You didn’t see anything.',
  );
  ps.forEach((x) => changeNeed(x, 'joy', 5));
  if (q) {
    savedGame.bond[bondKey(p, q)] = (savedGame.bond[bondKey(p, q)] || 0) + 0.5;
  }
  yield seconds(4);
  ps.forEach((x) => holdPose(x, x.model.cat ? 'loaf' : 'lie', 0.45));
  yield seconds(5);
  ps.forEach((x) => holdPose(x, 'sleep'));
  for (let i = 0; i < 8; i++) {
    emitParticles(
      'z',
      pick(ps)
        .headPos()
        .add(vec3(0.1, 0.15, 0)),
      1,
      {
        z: 0.2,
      },
    );
    yield seconds(1.4);
  }
}
