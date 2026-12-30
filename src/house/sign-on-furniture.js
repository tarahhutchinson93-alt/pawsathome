import { sound } from '../audio/sound-effects.js';
import { seconds } from '../core/units.js';
import { camera3d } from '../engine/renderer.js';
import { changeNeed, say } from '../game/session.js';
import { isStillUsing, worldPoint } from './smart-furniture.js';
import { angleTo, approach, setStatus } from '../pets/behavior/furniture-use.js';
import { careOf } from '../pets/care/special-needs.js';
import { angleToCamera } from '../pets/personality/persona-habits.js';
import { holdPose, untilStill, walkTo } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { taps } from '../state/taps.js';

export function* signOnFurniture(pet, it) {
  it.o.userData.sg = clock.now + 1.6;
  sound.tone(880, 880, 0.08, 'sine', 0.08);
  taps.flashTimer = 0.9;
  yield seconds(0.8);
  const c = careOf(pet.data);
  const q = approach(it);
  holdPose(pet, 'snoop', angleTo(pet, it.o.position), c.blind ? null : worldPoint(it, 1));
  pet.eyeT = clock.now + 30;
  yield seconds(0.7);
  walkTo(pet, q[0], q[1], true);
  yield untilStill(pet);
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  setStatus(pet, 'came when the light called');
  pet.delight = 0.8;
  changeNeed(pet, 'joy', 4);
  if (isStillUsing(pet)) {
    say(
      c.blind
        ? pet.data.name + ' heard the click and came right over.'
        : c.deaf
          ? 'Blink, blink: ' + pet.data.name + ' came straight to you. Tricks will work now.'
          : pet.data.name + ' has learned that blinking means come.',
    );
  }
  yield seconds(2.4);
}
