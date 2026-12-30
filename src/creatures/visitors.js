/**
 * Small wild visitors
 */
import { lerp, pick, randomBetween, smoothstep } from '../core/helpers.js';
import { HALF_PI, chance } from '../core/units.js';
import { birdModel, butterflyModel, squirrelModel } from './small-wildlife.js';
import { IS_NIGHT, scene } from '../engine/renderer.js';
import { walkableBounds } from '../house/pathfinding.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';

export const visitor = {
  on: false,
  o: null,
  k: 'fly',
  t: 8,
  v: null,
  flee: 0,
  by: null,
};

export function updateVisitor(dt) {
  const out = session.place === 'yard' && session.mode === 'play';
  if (!out) {
    if (visitor.o) {
      visitor.o.visible = false;
    }
    visitor.on = false;
    return;
  }
  if (!visitor.on) {
    if ((visitor.t -= dt) < 0) {
      const b = walkableBounds();
      visitor.k = IS_NIGHT || season.isWinter ? 'sq' : pick(['fly', 'fly', 'bird', 'sq']);
      if (visitor.o) {
        scene.remove(visitor.o);
      }
      visitor.o =
        visitor.k === 'fly' ? butterflyModel() : visitor.k === 'bird' ? birdModel() : squirrelModel();
      visitor.o.traverse((m) => {
        m.castShadow = true;
      });
      const s = chance(0.5) ? -1 : 1;
      visitor.s = s;
      visitor.a = randomBetween(6);
      visitor.age = 0;
      visitor.flee = 0;
      visitor.by = null;
      visitor.hx = 0;
      visitor.o.position.set(
        visitor.k === 'bird' ? randomBetween(2.5, -2.5) : s * (b.x1 + 1),
        visitor.k === 'bird' ? 3 : 0.4,
        visitor.k === 'bird' ? randomBetween(0.8, -1.4) : randomBetween(0.8, -1.6),
      );
      visitor.tz = visitor.o.position.z;
      scene.add(visitor.o);
      visitor.on = true;
    }
    return;
  }
  const o = visitor.o;
  const b = walkableBounds();
  visitor.age += dt;
  const f = visitor.flee;
  const t = visitor.age;
  if (visitor.k === 'fly') {
    o.position.x -= visitor.s * dt * (f ? 2.2 : 0.62);
    o.position.z = visitor.tz + Math.sin(t * 1.3 + visitor.a) * 0.7;
    o.position.y =
      0.55 + Math.sin(t * 2.7) * 0.22 + (f ? Math.min(2.6, (visitor.fa = (visitor.fa || 0) + dt) * 1.5) : 0);
    o.rotation.y = Math.sin(t) * 1.2;
    for (const w of o.userData.w) {
      w.rotation.y = Math.sin(t * 24) * 0.95 * w.userData.s;
    }
    if (!f) {
      visitor.fa = 0;
    }
  } else if (visitor.k === 'bird') {
    if (f) {
      visitor.fa = (visitor.fa || 0) + dt;
      o.position.y += dt * 2.6;
      o.position.x += visitor.s * dt * 2.4;
      for (const w of o.userData.w) {
        w.rotation.z = w.userData.s * Math.sin(t * 30) * 1.1;
      }
    } else {
      visitor.fa = 0;
      o.position.y =
        t < 1.2
          ? lerp(3, 0, smoothstep(0, 1.2, t))
          : Math.abs(Math.sin(t * 5)) * (Math.sin(t * 0.9) > 0.2 ? 0.05 : 0);
      if (t > 1.2 && Math.sin(t * 0.9) > 0.2) {
        o.position.x += Math.sin(visitor.a + t * 0.2) * dt * 0.4;
      }
      o.rotation.y = visitor.a + Math.sin(t * 0.7) * 0.8;
      o.rotation.x = t > 1.2 ? Math.max(0, Math.sin(t * 3.1)) * 0.5 : 0;
      for (const w of o.userData.w) {
        w.rotation.z = t < 1.2 ? w.userData.s * Math.sin(t * 30) : 0;
      }
      if (t > 16) {
        visitor.flee = 1;
      }
    }
  } else {
    const run = f || Math.sin(t * 1.1 + visitor.a) > -0.2;
    if (run) {
      o.position.x -= visitor.s * dt * (f ? 3.6 : 1.3);
    }
    o.position.y = run ? Math.abs(Math.sin(t * 11)) * 0.09 : 0;
    o.position.z = visitor.tz + (f ? -Math.min(2.6, (visitor.fa = (visitor.fa || 0) + dt) * 2.4) : 0);
    if (!f) {
      visitor.fa = 0;
    }
    o.rotation.y = run ? -visitor.s * HALF_PI : Math.sin(t * 2) * 0.6;
  }
  if (t > 26 || Math.abs(o.position.x) > b.x1 + 1.6 || o.position.y > 3.4) {
    scene.remove(o);
    visitor.on = false;
    visitor.by = null;
    visitor.t = randomBetween(24, 10);
  }
}
