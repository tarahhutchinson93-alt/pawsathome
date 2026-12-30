import { sound } from '../audio/sound-effects.js';
import { seconds } from '../core/units.js';
import { camera3d } from '../engine/renderer.js';
import { changeNeed, say } from '../game/session.js';
import { isStillUsing, pokeItem, standInFrontOf, worldPoint } from './smart-furniture.js';
import { angleTo, approach, setStatus } from '../pets/behavior/furniture-use.js';
import { careOf } from '../pets/care/special-needs.js';
import { hasPersonality } from '../pets/personality/personas.js';
import { holdPose, untilStill, walkTo } from '../scripting/script-runner.js';

export function* lookInMirror(pet, it) {
  const c = careOf(pet.data);
  {
    const s = (camera3d.position.x - it.o.position.x) * Math.cos(it.o.rotation.y) > 0 ? -1 : 1;
    yield standInFrontOf(pet, it, s * 0.52, it.F.d / 2 + 0.45);
  }
  const yw = angleTo(pet, it.o.position);
  if (c.blind) {
    holdPose(pet, 'sniff', yw);
    yield seconds(1.4);
    holdPose(pet, 'boop', yw);
    yield seconds(0.8);
    pokeItem(it, 0.4);
    if (isStillUsing(pet)) {
      say(pet.data.name + ' bumps the glass with a nose. Cold. Smooth. Not a friend.');
    }
    yield seconds(1.6);
    return;
  }
  setStatus(pet, 'meeting the other ' + (pet.model.cat ? 'cat' : 'dog'));
  holdPose(pet, 'snoop', yw, worldPoint(it, 0.6));
  yield seconds(1.2);
  pet.headTiltTimer = 1.1;
  pet.headTiltAngle = 0.4;
  yield seconds(1.1);
  pet.headTiltTimer = 1.1;
  pet.headTiltAngle = -0.4;
  yield seconds(1.1);
  if (hasPersonality(pet, 'proud')) {
    holdPose(pet, 'sit', yw, worldPoint(it, 0.7));
    pet.slowBlink();
    if (isStillUsing(pet)) {
      say(pet.data.name + ' could look at ' + pet.data.name + ' all day.');
    }
    yield seconds(4);
    holdPose(pet, 'groom', yw);
    yield seconds(2.5);
  } else if (hasPersonality(pet, 'fearful')) {
    pet.fear = 0.7;
    pet.hop(0.12);
    holdPose(pet, 'crouch', yw, worldPoint(it, 0.5));
    yield seconds(1);
    if (isStillUsing(pet)) {
      say(pet.data.name + ' jumped. So did the other one. Fair enough.');
    }
    yield seconds(1.6);
    holdPose(pet, 'sniff', yw);
    yield seconds(1.2);
    pet.fear = 0.1;
  } else if (hasPersonality(pet, 'brave') || pet.data.per.bold > 0.75) {
    for (let i = 0; i < 3; i++) {
      pet.open(0.25);
      sound.voice(pet);
      pet.hop(0.06);
      yield seconds(0.6);
    }
    if (isStillUsing(pet)) {
      say(
        'The dog in the mirror barks back every single time.'
          .replace('dog', pet.model.cat ? 'cat' : 'dog')
          .replace('barks', pet.model.cat ? 'meows' : 'barks'),
      );
    }
    yield seconds(1);
  } else {
    holdPose(pet, 'bow', yw, worldPoint(it, 0.4));
    pet.wiggleTimer = 1;
    pet.wag = 0.9;
    yield seconds(1.2);
    pet.hop(0.18);
    yield seconds(0.7);
    if (isStillUsing(pet)) {
      say('The new friend copies everything ' + pet.data.name + ' does!');
    }
  }
  holdPose(pet, 'five', yw);
  yield seconds(0.8);
  pokeItem(it, 0.6);
  const q = approach(it, [it.F.w / 2 + 0.5, -0.1]);
  walkTo(pet, q[0], q[1]);
  yield untilStill(pet);
  holdPose(pet, 'sniff', angleTo(pet, it.o.position));
  yield seconds(1);
  pet.headTiltTimer = 1.2;
  pet.headTiltAngle = 0.3;
  changeNeed(pet, 'joy', 7);
  yield seconds(1.2);
}
