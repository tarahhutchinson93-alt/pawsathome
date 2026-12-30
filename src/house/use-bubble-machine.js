import * as THREE from 'three';
import { sound } from '../audio/sound-effects.js';
import { clamp, randomBetween, vec3 } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d, scene } from '../engine/renderer.js';
import { changeNeed, say } from '../game/session.js';
import { isStillUsing, screenMaterial } from './smart-furniture.js';
import { angleTo, setStatus } from '../pets/behavior/furniture-use.js';
import { careOf } from '../pets/care/special-needs.js';
import { angleToCamera } from '../pets/personality/persona-habits.js';
import { holdPose, localPoint } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';

export function* useBubbleMachine(pet, it) {
  const u = it.o.userData;
  const c = careOf(pet.data);
  yield screenMaterial(pet, it, 0.2, it.F.d / 2 + 1);
  u.bub = clock.now + 9;
  setStatus(pet, c.blind ? 'feeling the bubbles tickle' : 'popping bubbles');
  const N = [];
  try {
    for (let i = 0; i < 22; i++) {
      if (i < 18) {
        const b = new THREE.Mesh(
          new THREE.SphereGeometry(randomBetween(0.075, 0.04), 12, 9),
          new THREE.MeshStandardMaterial({
            color: '#dff4ff',
            transparent: true,
            opacity: 0.42,
            roughness: 0.05,
          }),
        );
        b.position.copy(it.o.localToWorld(vec3(0, 0.3, 0.34)));
        b.v = [randomBetween(0.35, -0.35), randomBetween(0.35, 0.12), randomBetween(0.6, 0.3)];
        b.t = 0;
        scene.add(b);
        N.push(b);
      }
      const tg = N[Math.max(0, N.length - 4)];
      for (let t = 0; t < 0.4; t += clock.frameSeconds) {
        for (const b of N) {
          b.t += clock.frameSeconds;
          const d = localPoint(
            {
              position: vec3(0, 0, 0),
              rotation: it.o.rotation,
            },
            b.v[0],
            b.v[2],
          );
          b.position.x += d[0] * clock.frameSeconds * 0.7;
          b.position.z += d[1] * clock.frameSeconds * 0.7;
          b.position.y += (b.v[1] + Math.sin(clock.now * 2 + b.v[0] * 9) * 0.08) * clock.frameSeconds;
          if (
            b.visible &&
            (b.t > 4.5 || b.position.distanceTo(pet.headPos()) < 0.24 * pet.root.scale.x + 0.1)
          ) {
            b.visible = false;
            sound.tone(900, 1500, 0.05, 'sine', 0.06);
            emitParticles('drop', b.position, 1, {
              z: 0.04,
            });
            if (b.t < 4.5) {
              changeNeed(pet, 'joy', 1);
            }
          }
        }
        if (tg && tg.visible && !c.blind) {
          pet.look = tg.position;
          pet.wantYaw = angleTo(pet, tg.position);
          if (pet.jumpTime > 1.3 && tg.position.y < 1.3) {
            pet.pose = 'reach';
            pet.hop(clamp(tg.position.y - 0.35, 0.12, 0.45));
            tg.visible = chance(0.4);
            if (!tg.visible) {
              sound.pop();
              emitParticles('drop', tg.position, 2, {
                z: 0.05,
              });
            }
          } else if (pet.jumpTime > 1) {
            pet.pose = 'bow';
          }
        } else if (c.blind) {
          pet.pose = i % 6 < 3 ? 'sit' : 'snoop';
        }
        pet.activity = 'do';
        pet.t = 9;
        yield seconds(0);
      }
    }
  } finally {
    u.bub = 0;
    for (const b of N) {
      scene.remove(b);
      b.geometry.dispose();
    }
  }
  holdPose(pet, 'sit', angleToCamera(pet), camera3d.position);
  pet.delight = 0.8;
  changeNeed(pet, 'joy', 7);
  if (isStillUsing(pet)) {
    say(
      c.blind
        ? 'Tiny cold kisses on the nose. ' + pet.data.name + ' approves.'
        : 'Every bubble has been dealt with.',
    );
  }
  yield seconds(1.4);
}
