import { sound } from '../audio/sound-effects.js';
import { clamp, lerp, randomBetween, vec3 } from '../core/helpers.js';
import { PI, seconds } from '../core/units.js';
import { scene } from '../engine/renderer.js';
import { changeNeed, say } from '../game/session.js';
import { freeCell, walkableBounds } from './pathfinding.js';
import { isStillUsing, pokeItem, screenMaterial, worldPoint } from './smart-furniture.js';
import { angleTo, approach, mouthAt, setStatus } from '../pets/behavior/furniture-use.js';
import { careOf } from '../pets/care/special-needs.js';
import { holdPose, untilStill, walkTo } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';

export function* diveInLaundry(pet, it) {
  const b = it.o.userData.lb;
  const h0 = b.position.clone();
  const c = careOf(pet.data);
  yield screenMaterial(pet, it, -0.5, it.F.d / 2 + 0.45);
  setStatus(pet, 'waiting for the pop');
  holdPose(pet, pet.model.cat ? 'crouch' : 'bow', angleTo(pet, it.o.position), worldPoint(it, 0.4));
  pet.wiggleTimer = 1;
  yield seconds(1.1);
  try {
    for (let n = 0; n < 2; n++) {
      sound.tone(180, 520, 0.12, 'square', 0.09);
      pokeItem(it, 0.8);
      const B = walkableBounds();
      const q = freeCell(
        clamp(it.o.position.x + randomBetween(2.6, -2.6), B.x0 + 0.3, B.x1 - 0.3),
        randomBetween(1.7, 0.5),
      );
      const s = it.o.localToWorld(vec3(0, 0.4, 0.35));
      const e = vec3(q[0], 0.075, q[1]);
      scene.add(b);
      const dur = 1;
      for (let t = 0; t < 1; t += clock.frameSeconds / dur) {
        b.position.lerpVectors(s, e, t);
        b.position.y =
          lerp(s.y, 0.075, t) +
          Math.sin(Math.min(1, t / 0.7) * PI) * 0.75 * (t < 0.7 ? 1 : 0) +
          (t > 0.7 ? Math.sin(((t - 0.7) / 0.3) * PI) * 0.16 : 0);
        pet.look = b.position;
        if (t > 0.12 && pet.activity !== 'walk' && !c.blind) {
          walkTo(pet, q[0], q[1], true);
        }
        yield seconds(0);
      }
      if (c.blind) {
        for (const j of [0, 0.1, 0.2]) {
          sound.tone(2300, 2200, 0.09, 'triangle', 0.05, j);
        }
        holdPose(pet, 'snoop', angleTo(pet, b.position), b.position);
        yield seconds(0.7);
        walkTo(pet, q[0], q[1], false, 'sniff');
      }
      yield untilStill(pet);
      holdPose(pet, 'sniff', angleTo(pet, b.position), b.position);
      yield seconds(0.4);
      if (pet.model.cat) {
        for (let i = 0; i < 4; i++) {
          holdPose(pet, 'five', angleTo(pet, b.position));
          b.position.x += randomBetween(0.14, -0.14);
          yield seconds(0.4);
        }
        holdPose(pet, 'sit');
        yield seconds(0.6);
      } else {
        const r = approach(it, [0.45, it.F.d / 2 + 0.42]);
        walkTo(pet, r[0], r[1], true);
        while (pet.activity === 'walk') {
          b.position.copy(mouthAt(pet));
          yield seconds(0);
        }
        holdPose(pet, 'snoop', angleTo(pet, it.o.position));
        for (let t = 0; t < 0.5; t += clock.frameSeconds) {
          b.position.copy(mouthAt(pet));
          yield seconds(0);
        }
        sound.tone(260, 180, 0.08, 'triangle', 0.14);
        pet.delight = 0.8;
      }
      it.o.add(b);
      b.position.copy(h0);
      changeNeed(pet, 'joy', 6);
      changeNeed(pet, 'energy', -3);
      yield seconds(0.6);
    }
    if (isStillUsing(pet)) {
      say(
        pet.model.cat
          ? pet.data.name + ' will not be bringing that back.'
          : pet.data.name + ' has worked out how to play fetch alone. You have been replaced.',
      );
    }
  } finally {
    it.o.add(b);
    b.position.copy(h0);
  }
}
