import { sound } from '../audio/sound-effects.js';
import { randomBetween } from '../core/helpers.js';
import { seconds } from '../core/units.js';
import { camera3d } from '../engine/renderer.js';
import { changeNeed, say } from '../game/session.js';
import { isStillUsing, screenMaterial } from './smart-furniture.js';
import { setStatus } from '../pets/behavior/furniture-use.js';
import { holdPose, localPoint } from '../scripting/script-runner.js';

export function* playInPaperBag(pet, it) {
  const b = it.o.userData.bagg;
  const [x, z] = localPoint(it.o, 0, 1.05);
  const r = it.o.rotation.y;
  const ru = () => {
    b.scale.set(1 + randomBetween(0.03, -0.03), 1 + randomBetween(0.04, -0.04), 1);
    sound.tone(randomBetween(3200, 1800), randomBetween(2400, 1200), 0.05, 'sawtooth', 0.02);
  };
  yield screenMaterial(pet, it, 0, 1.05);
  if (!pet.model.cat) {
    holdPose(pet, 'sniff', r + Math.PI);
    pet.nudge(...localPoint(it.o, 0, 0.86 * pet.root.scale.x + 0.12), 0.6);
    setStatus(pet, 'has a head in a bag');
    for (let i = 0; i < 6; i++) {
      ru();
      yield seconds(0.4);
    }
    if (isStillUsing(pet)) {
      say(pet.data.name + ' checked. No sandwiches.');
    }
    holdPose(pet, 'stand');
    pet.nudge(x, z, 0.5);
    pet.shake2 = 0.4;
    yield seconds(1.2);
    b.scale.set(1, 1, 1);
    changeNeed(pet, 'joy', 5);
    return;
  }
  holdPose(pet, 'crouch', r + Math.PI);
  pet.wiggleTimer = 1;
  yield seconds(1);
  pet.free = true;
  pet.off0 = [x, z];
  pet.nudge(...localPoint(it.o, 0, 0.12), 0.7);
  pet.pose = 'crouch';
  for (let i = 0; i < 3; i++) {
    ru();
    yield seconds(0.3);
  }
  setStatus(pet, 'lives in a bag now');
  pet.wantYaw = r;
  yield seconds(0.9);
  for (let i = 0; i < 4; i++) {
    holdPose(pet, 'loaf', r, camera3d.position);
    yield randomBetween(2, 1);
    ru();
    pet.tw = 0.3;
  }
  holdPose(pet, 'crouch');
  pet.wiggleTimer = 0.8;
  ru();
  yield seconds(0.8);
  if (isStillUsing(pet)) {
    say('Surprise! ' + pet.data.name + ' was a bag all along.');
  }
  pet.leap(x, 0, z);
  yield () => !pet.leapArc;
  pet.free = false;
  pet.off0 = null;
  b.scale.set(1, 1, 1);
  pet.delight = 0.4;
  changeNeed(pet, 'joy', 9);
  yield seconds(0.8);
}
