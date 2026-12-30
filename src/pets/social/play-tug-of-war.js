import { sound } from '../../audio/sound-effects.js';
import { chancePerFrame, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { cylinder, sphere } from '../../engine/shapes.js';
import { meetFaceToFace } from './together.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';

export function* playTugOfWar(a, b) {
  const s = yield* meetFaceToFace(a, b, 0.2);
  if (!props.rope) {
    props.rope = cylinder(0.022, 0.022, 1, matte('#e0564c'), 0, 0, 0, 10);
    props.rope.add(sphere(0.045, matte('#fff4e2'), 0, 0.5, 0), sphere(0.045, matte('#fff4e2'), 0, -0.5, 0));
    scene.add(props.rope);
  }
  props.rope.visible = true;
  holdPose(a, 'crouch');
  holdPose(b, 'crouch');
  const w = chance(0.5) ? 1 : -1;
  const ax = a.pos.x;
  const bx = b.pos.x;
  for (let t = 0; t < 4.6; t += clock.frameSeconds) {
    const o = Math.sin(t * 3.1) * 0.13 + (t > 3.4 ? (t - 3.4) * w * 0.3 : 0);
    a.pos.x = ax + o;
    b.pos.x = bx + o;
    a.wiggleTimer = b.wiggleTimer = 0.1;
    const m = (pet) => {
      const h = vec3(0, 0, 0)
        .copy(pet.model.nose)
        .sub(vec3(...pet.model.B.head))
        .add(vec3(0, -pet.model.hs * 0.3, -0.01));
      return pet.bones.head.localToWorld(h);
    };
    const A = m(a);
    const B = m(b);
    props.rope.position.copy(A).add(B).multiplyScalar(0.5);
    const v = B.clone().sub(A);
    props.rope.scale.y = v.length() + 0.05;
    props.rope.quaternion.setFromUnitVectors(vec3(0, 1, 0), v.normalize());
    if (chancePerFrame(0.02)) {
      sound.tone(150, 110, 0.18, 'sawtooth', 0.07);
    }
    yield seconds(0);
  }
  props.rope.visible = false;
  const win = w * s > 0 ? b : a;
  const lo = win === a ? b : a;
  holdPose(win, win.model.cat ? 'sit' : 'stand', 0);
  win.delight = 1;
  win.hop(0.2);
  emitParticles('star', win.headPos(), 5);
  holdPose(lo, 'sit');
  lo.headTiltTimer = 1.5;
  lo.headTiltAngle = 0.3;
  yield seconds(1.8);
  return win.data.name + ' won the tug of war!';
}
