import { sound } from '../audio/sound-effects.js';
import { chancePerFrame, clamp, lerp, randomBetween, smoothstep, vec3 } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { changeNeed, say } from '../game/session.js';
import { freeCell, hasClearLine, walkableBounds } from './pathfinding.js';
import { isStillUsing, standInFrontOf } from './smart-furniture.js';
import { angleTo, approach, climbOff, setStatus } from '../pets/behavior/furniture-use.js';
import { hasPersonality } from '../pets/personality/personas.js';
import { holdPose } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';

export function* rideVacuum(pet, it) {
  const v = it.o.userData.vac;
  const B = walkableBounds();
  const W = () => v.getWorldPosition(vec3(0, 0, 0));
  const to = function* (wx, wz, sp, f) {
    const q = it.o.worldToLocal(vec3(wx, 0, wz));
    const a = [v.position.x, v.position.z];
    const L = Math.hypot(q.x - a[0], q.z - a[1]);
    const ya = Math.atan2(q.x - a[0], q.z - a[1]);
    const y0 = v.rotation.y;
    const dy = Math.atan2(Math.sin(ya - y0), Math.cos(ya - y0));
    for (let t = 0; t < 1; t += clock.frameSeconds / 0.35) {
      v.rotation.y = y0 + dy * smoothstep(0, 1, t);
      if (f) {
        f();
      }
      yield seconds(0);
    }
    for (let t = 0; t < 1; t += (clock.frameSeconds * sp) / Math.max(0.2, L)) {
      v.position.x = lerp(a[0], q.x, t);
      v.position.z = lerp(a[1], q.z, t);
      if (f) {
        f();
      }
      if (chance(clock.frameSeconds * 7)) {
        emitParticles('dirt', W().add(vec3(0, 0.03, 0)), 1, {
          z: 0.04,
          g: 1,
        });
      }
      yield seconds(0);
    }
  };
  const spot = () => {
    for (let i = 0; i < 12; i++) {
      const q = freeCell(randomBetween(B.x1 - 0.3, B.x0 + 0.3), randomBetween(1.8, -0.2));
      const w = W();
      if (hasClearLine(w.x, w.z, q[0], q[1]) || i > 10) {
        return q;
      }
    }
  };
  try {
    yield standInFrontOf(pet, it, 0, it.F.d / 2 + 0.45);
    sound.tone(420, 620, 0.2, 'triangle', 0.12);
    const s = pet.root.scale.x * pet.model.H < 0.5;
    if (pet.model.cat || (s && hasPersonality(pet, 'playful', 'brave', 'curious', 'mischief'))) {
      setStatus(pet, 'riding the vacuum');
      holdPose(pet, 'crouch', angleTo(pet, W()), W());
      yield seconds(0.6);
      const w = W();
      pet.off0 = [pet.pos.x, pet.pos.z];
      pet.free = true;
      pet.leap(w.x, 0.13, w.z);
      yield () => !pet.leapArc;
      holdPose(pet, 'sit', null, null);
      yield seconds(0.4);
      const f = () => {
        const w = W();
        pet.pos.set(w.x, 0.13, w.z);
        pet.ride = 1;
        pet.yaw = pet.wantYaw = it.o.rotation.y + v.rotation.y;
        for (const q in pet.F) {
          pet.F[q].new = 1;
        }
      };
      if (isStillUsing(pet)) {
        say(pet.data.name + ' has a chauffeur now.');
      }
      for (let i = 0; i < 5; i++) {
        const q = spot();
        yield* to(q[0], q[1], 0.62, f);
        if (i === 2) {
          pet.slowBlink();
        }
      }
      yield* to(it.o.position.x, it.o.position.z + 0.02, 0.7, f);
      pet.ride = 0;
      pet.off0 = approach(it);
      changeNeed(pet, 'joy', 12);
      yield* climbOff(pet);
    } else {
      setStatus(pet, 'chasing the vacuum');
      for (let i = 0; i < 3; i++) {
        const q = spot();
        const g = to(q[0], q[1], 0.8);
        let d;
        do {
          d = g.next();
          const w = W();
          const k = Math.hypot(w.x - pet.pos.x, w.z - pet.pos.z);
          pet.activity = 'do';
          pet.pose = k < 0.75 ? 'sniff' : 'stand';
          pet.look = w;
          pet.fast = true;
          pet.wantYaw = angleTo(pet, w);
          pet.forcedSpeed = clamp((k - 0.72) * 2.4, 0, 2.1);
          if (chancePerFrame(0.02)) {
            pet.open(0.2);
            sound.voice(pet);
          }
          yield seconds(0);
        } while (!d.done);
        pet.forcedSpeed = 0;
        if (i === 1 && isStillUsing(pet)) {
          say(pet.data.name + ' has opinions about this thing.');
        }
      }
      pet.forcedSpeed = 0;
      holdPose(pet, 'bow', angleTo(pet, W()), W());
      pet.wiggleTimer = 0.8;
      yield seconds(1);
      yield* to(it.o.position.x, it.o.position.z + 0.02, 0.9);
      changeNeed(pet, 'joy', 10);
      changeNeed(pet, 'energy', -4);
    }
  } finally {
    pet.forcedSpeed = 0;
    pet.ride = 0;
    v.position.set(0, 0, 0);
    v.rotation.y = 0;
  }
}
