/**
 * No single-frame twitches: heads and necks ease between poses
 */
import { clamp, ease } from '../../core/helpers.js';
import { Pet } from '../pet.js';

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  const u0 = Pet.prototype.update;
  const AX = ['x', 'y', 'z'];
  Pet.prototype.update = function (dt, time) {
    u0.call(this, dt, time);
    const q = this.sm || (this.sm = {});
    if (dt <= 0) {
      return;
    }
    if (this.flip.rotation.x) {
      this.flip.rotation.x =
        Math.abs(this.flip.rotation.x) < 0.004 ? 0 : this.flip.rotation.x * (1 - ease(3.5, dt));
    }
    const fast = this.shake > 0 || this.shake2 > 0 ? 26 : 0;
    for (const n of ['neck', 'head']) {
      const r = this.bones[n].rotation;
      const o = q[n];
      if (!o) {
        q[n] = {
          x: r.x,
          y: r.y,
          z: r.z,
        };
        continue;
      }
      if (q.seen !== this.root.visible) {
        o.x = r.x;
        o.y = r.y;
        o.z = r.z;
        continue;
      }
      const lim = Math.max(fast, 4.2) * Math.min(dt, 0.05);
      for (const a of AX) {
        const d = r[a] - o[a];
        const m = Math.max(lim, Math.abs(d) * ease(14, dt));
        o[a] += clamp(d, -m, m);
        r[a] = o[a];
      }
    }
    q.seen = this.root.visible;
  };
}
