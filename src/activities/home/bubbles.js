import * as THREE from 'three';
import { activityProps } from './base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { clamp, ease, randomBetween, vec3 } from '../../core/helpers.js';
import { emitParticles, particleMaterials } from '../../engine/particles.js';
import { scene } from '../../engine/renderer.js';
import { mouseStep } from '../../house/toy-props.js';
import { restingToyPoint } from '../../input/pointer-input.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';
import { session } from '../../state/session.js';

export /* bubbles */
const bubbles = [];

export function blowBubbles(at) {
  for (let i = 0; i < 5 && bubbles.length < 16; i++) {
    const s = new THREE.Sprite(particleMaterials.bub.clone());
    s.scale.setScalar(randomBetween(0.24, 0.13));
    s.position.set(
      at.x + randomBetween(0.3, -0.3),
      clamp(at.y, 0.4, 1.3) + randomBetween(0.2, -0.2),
      at.z + randomBetween(0.2, -0.2),
    );
    scene.add(s);
    bubbles.push({
      s,
      t: randomBetween(9, 6),
      v: vec3(randomBetween(0.18, -0.18), randomBetween(0.09, 0.0), randomBetween(0.1, -0.12)),
      q: randomBetween(6),
    });
  }
  sound.tone(500, 900, 0.12, 'sine', 0.1);
}

export function popBubble(b) {
  const i = bubbles.indexOf(b);
  if (i < 0) {
    return;
  }
  bubbles.splice(i, 1);
  emitParticles('drop', b.s.position, 3, {
    z: 0.06,
    g: 3,
  });
  scene.remove(b.s);
  b.s.material.dispose();
  sound.tone(900, 1400, 0.05, 'sine', 0.14);
}

export function updateBubbles(dt) {
  mouseStep(dt);
  for (const b of [...bubbles]) {
    b.t -= dt;
    b.q += dt;
    b.s.position.addScaledVector(b.v, dt);
    b.s.position.x += Math.sin(b.q * 1.3) * dt * 0.12;
    b.s.position.y = clamp(b.s.position.y, 0.3, 1.35);
    if (b.t < 0) {
      popBubble(b);
    }
  }
  if (session.tool === 'dot') {
    props.laserDot.position.lerp(restingToyPoint, ease(10, dt));
    props.laserDot.position.y = 0.034;
  }
  if (session.tool === 'fly' && activityProps.fly.visible) {
    const t = clock.now * 0.8;
    props.wand.position.set(
      Math.sin(t) * 1.7 + Math.sin(t * 2.7) * 0.4,
      0.75 + Math.sin(t * 1.9) * 0.33,
      0.9 + Math.cos(t * 0.8) * 0.6,
    );
    activityProps.fly.position.copy(props.wand.position);
    activityProps.fly.rotation.y = Math.cos(t) * 0.8;
    for (const w of activityProps.fly.children) {
      if (w.userData.s) {
        w.rotation.y = w.userData.s * (0.2 + Math.abs(Math.sin(clock.now * 13)) * 1.1);
      }
    }
  }
}
