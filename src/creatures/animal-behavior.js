/**
 * What the animals get up to
 */
import * as THREE from 'three';
import { isAudioOn, scaleVoice, synthesizeVoice } from '../audio/voices.js';
import { extensible } from '../core/extensible.js';
import { clamp, color, ease, lerp, noise, randomBetween, vec3 } from '../core/helpers.js';
import { HALF_PI, chance } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { gardenGroup, grassPalette } from '../engine/renderer.js';
import { petsHere } from '../house/travel.js';
import { buildGarden } from '../house/yard.js';
import { cameraShift } from '../input/camera-controls.js';
import { OUTINGS, updateCritters } from '../outings/destinations.js';
import { clock } from '../state/clock.js';
import { graphics } from '../state/graphics.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';

export const nearestPet = (x, z) => {
  let b = null;
  let d = 9;
  for (const p of petsHere()) {
    const q = Math.hypot(p.pos.x - x, p.pos.z - z);
    if (q < d) {
      d = q;
      b = p;
    }
  }
  return [d, b];
};

export const faceVisitor = (o, a, dt, k = 5) => {
  const d = Math.atan2(Math.sin(a - o.rotation.y), Math.cos(a - o.rotation.y));
  o.rotation.y += d * ease(k, dt);
};

export function strollTo(c, dt, sp, tx, tz) {
  const o = c.o;
  const dx = tx - o.position.x;
  const dz = tz - o.position.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.06) {
    return true;
  }
  const v = Math.min(sp, d * 3);
  faceVisitor(o, Math.atan2(dx, dz), dt, 6);
  o.position.x += Math.sin(o.rotation.y) * v * dt;
  o.position.z += Math.cos(o.rotation.y) * v * dt;
  return false;
}

export const ANIMAL_VOICES = {
  sheep: {
    d: 0.55,
    f: [
      [0, 360],
      [0.3, 430],
      [1, 330],
    ],
    F: [
      [0, 620, 1500, 2600],
      [0.5, 820, 1400, 2600],
      [1, 600, 1300, 2500],
    ],
    g: [
      [0, 0.001],
      [0.1, 1],
      [0.8, 0.7],
      [1, 0.001],
    ],
    r: 0.05,
    b: 0.1,
    am: [9, 0.55],
    v: 0.3,
  },
  cow: {
    d: 1.5,
    f: [
      [0, 120],
      [0.25, 165],
      [0.7, 158],
      [1, 105],
    ],
    F: [
      [0, 280, 640, 2200],
      [0.4, 480, 880, 2300],
      [1, 300, 620, 2000],
    ],
    g: [
      [0, 0.001],
      [0.15, 0.8],
      [0.7, 1],
      [1, 0.001],
    ],
    r: 0.02,
    b: 0.05,
    sub: 0.15,
    v: 0.42,
  },
  pig: {
    d: 0.16,
    f: [
      [0, 150],
      [0.5, 190],
      [1, 120],
    ],
    F: [
      [0, 520, 1300, 2600],
      [1, 420, 1100, 2400],
    ],
    g: [
      [0, 0.001],
      [0.2, 1],
      [1, 0.001],
    ],
    r: 0.2,
    rf: 70,
    b: 0.4,
    v: 0.34,
  },
  hen: {
    d: 0.09,
    f: [
      [0, 520],
      [0.5, 700],
      [1, 480],
    ],
    F: [
      [0, 900, 1900, 3300],
      [1, 800, 1700, 3100],
    ],
    g: [
      [0, 0.001],
      [0.2, 1],
      [1, 0.001],
    ],
    r: 0.03,
    b: 0.08,
    v: 0.22,
  },
  marm: {
    d: 0.28,
    f: [
      [0, 2600],
      [0.3, 3100],
      [1, 2500],
    ],
    F: [
      [0, 2700, 4200, 6000],
      [1, 2600, 4100, 6000],
    ],
    b: 0.03,
    v: 0.16,
  },
  eagle: {
    d: 0.5,
    f: [
      [0, 1900],
      [0.3, 2500],
      [1, 1500],
    ],
    F: [
      [0, 2000, 3300, 5200],
      [1, 1700, 3000, 5000],
    ],
    r: 0.02,
    b: 0.05,
    v: 0.1,
  },
};

export const animalSpeak = extensible(function (k, c, n = 1, v = 1) {
  if (isAudioOn()) {
    for (let i = 0; i < n; i++) {
      synthesizeVoice(
        scaleVoice(ANIMAL_VOICES[k], randomBetween(1.08, 0.93), 1),
        i * (ANIMAL_VOICES[k].d + 0.06),
        v,
        clamp(((c ? c.o.position.x : 0) - cameraShift.x) * 0.14, -0.7, 0.7),
      );
    }
  }
});

export /* the grass: real blades, bending in the wind */
const grassUniforms = {
  value: 0,
};

export const grassMaterial = () => {
  const m = new THREE.MeshLambertMaterial({
    color: '#ffffff',
    side: 2,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.tm = grassUniforms;
    s.vertexShader =
      'uniform float tm;varying float vh;\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvh=position.y;vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float wv=sin(tm*1.7+ip.x*.9+ip.z*.7)*.5+sin(tm*3.1+ip.x*2.3)*.22;transformed.x+=wv*vh*vh*2.6;',
        )
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,.25);');
    s.fragmentShader =
      'varying float vh;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'),
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.8+vh*2.6;');
  };
  return m;
};

export const grassWind = () => {
  grassUniforms.value = clock.now;
};

export function gardenWind() {
  if (session.place === 'yard') {
    grassWind();
  }
}

/** How far grass grows to each side, unless the place says otherwise. */
const GRASS_REACH = 9.5;

export function plantGrass(g, into, n = 5200) {
  if (season.isWinter) {
    n = (n * 0.12) | 0;
  }
  if (graphics.qualityReduction) {
    n = (n * 0.45) | 0;
  }
  const bl = new THREE.BufferGeometry();
  const v = [];
  const ix = [];
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1;
    const c = Math.cos(a) * 0.03;
    const s = Math.sin(a) * 0.03;
    const l = k * 0.035 - 0.03;
    v.push(
      c - 0.009,
      0,
      s,
      c + 0.009,
      0,
      s,
      c + l * 0.5 - 0.006,
      0.08,
      s,
      c + l * 0.5 + 0.006,
      0.08,
      s,
      c + l * 1.5,
      0.145 - k * 0.02,
      s,
    );
    const b = k * 5;
    ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
  }
  bl.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  bl.setIndex(ix);
  bl.computeVertexNormals();
  const m = new THREE.InstancedMesh(bl, grassMaterial(), n);
  const M = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const cs = grassPalette().map(color);
  const e = vec3(0, 1, 0);
  const O = OUTINGS[session.outingKey];
  const OB = O.obs || [];
  const grassReach = O.grassReach ?? GRASS_REACH;
  let i = 0;
  let tr = 0;
  while (i < n && tr++ < n * 4) {
    const f = chance(0.62);
    const x = randomBetween(grassReach, -grassReach);
    const z = f
      ? randomBetween(-2.3, session.outingKey === 'yard' || session.outingKey == null ? -3.75 : -8.5)
      : randomBetween(4.4, -2.6);
    const d = Math.abs(z) < 2.4 && Math.abs(x) < 5.4;
    if (session.outingKey === 'hike' && Math.abs(z - 0.85 - Math.sin(x * 0.4) * -0.18) < 0.72) {
      continue;
    }
    if (
      session.outingKey === 'farm' &&
      (((x - 0.6) / 5.2) ** 2 + ((z + 0.5) / 2.15) ** 2 < 1 ||
        (x > -6.6 && x < -1.9 && z < -2.9 && z > -5.6 && chance(0.5)))
    ) {
      continue;
    }
    if (
      (session.outingKey === 'hike' && Math.hypot(x + 4.6, z + 3.4) < 1.7) ||
      (session.outingKey === 'park' && Math.hypot(x - 4.6, (z + 3.6) * 1.5) < 2.1) ||
      (session.outingKey === 'woods' && Math.abs(z + 4.5) < 1.1)
    ) {
      continue;
    }
    if (O.isBare?.(x, z)) continue;
    if (O && O.br && O.br.some((q) => Math.hypot(x - q[0], z - q[1]) < 0.6)) {
      continue;
    }
    if (
      session.outingKey === 'farm' &&
      (Math.abs(z - 1.35) < 0.7 ||
        Math.hypot(x - 9.2, (z - 0.35) * 1.7) < 1.5 ||
        (x < -6.9 && z < -3 && z > -5.2))
    ) {
      continue;
    }
    if (OB.some((o) => Math.abs(x - o[0]) < o[3] / 2 && Math.abs(z - o[1]) < o[4] / 2)) {
      continue;
    }
    if (session.outingKey === 'farm' && Math.hypot(x + 3.6, (z - 0.35) * 1.6) < 1.05) {
      continue;
    }
    if (noise(x * 0.8, z * 0.8, 3) < -0.22) {
      continue;
    }
    const h = randomBetween(1.25, 0.65) * (d ? 0.55 : 1);
    q.setFromAxisAngle(e, randomBetween(6.3));
    M.compose(vec3(x, 0, z), q, vec3(1, h, 1));
    m.setMatrixAt(i, M);
    m.setColorAt(i, cs[i % cs.length].clone().multiplyScalar(randomBetween(1.08, 0.86)));
    i++;
  }
  m.count = i;
  m.receiveShadow = true;
  m.frustumCulled = false;
  into.add(m);
  return m;
}
/* older places get grass as well */

/** Runs once at start-up, in the order listed in app/features.js. */

/* older places get grass as well */

/** Runs once at start-up, in the order listed in app/features.js. */
function extendUpdateCritters(base) {
  return function (dt) {
    base(dt);
    if (session.place !== 'yard') {
      return;
    }
    const O = OUTINGS[session.outingKey];
    if (!O.g) {
      return;
    }
    if (O.wf) {
      O.wf.offset.y += dt * 1.15;
    }
    if (O.wf && chance(dt * 9)) {
      emitParticles(
        'drop',
        vec3(-4.62 + randomBetween(0.5, -0.5), 0.15, -3.55 + randomBetween(0.2, -0.2)),
        1,
        {
          z: 0.08,
          g: 1.4,
          vy: 0.9,
        },
      );
    }
    if (O.flag) {
      O.flag.rotation.y = Math.sin(clock.now * 2.6) * 0.35;
    }
    grassWind();
    for (const c of O.crit) {
      const o = c.o;
      const u = o.userData;
      const [d, p] = c.own ? [9, null] : nearestPet(o.position.x, o.position.z);
      c.t -= dt;
      if (c.k === 'deer') {
        const h = u.head;
        const al = c.flee > 0;
        c.a = lerp(c.a, al || c.up > 0 || d < 2.2 ? 0 : 1, ease(3, dt));
        h.rotation.x = lerp(h.rotation.x, c.a * (1.95 + Math.sin(clock.now * 2 + c.p) * 0.06), ease(4, dt));
        u.tail2.rotation.z = Math.sin(clock.now * (al ? 20 : 3) + c.p) * 0.4;
        if (c.up > 0) {
          c.up -= dt;
        }
        if (al) {
          c.flee -= dt;
          strollTo(c, dt, 2.6, c.x + (c.x > 0 ? 5 : -3), c.z - 4.5);
          o.position.y = Math.abs(Math.sin(clock.now * 7)) * 0.16;
        } else {
          o.position.y = 0;
          if (!c.own) {
            if (p && p.v > 1.7 && d < 2.6) {
              c.flee = 5;
            }
            if (c.t < 0) {
              c.t = randomBetween(9, 4);
              c.tx = c.x + randomBetween(0.7, -0.7);
              c.tz = c.z + randomBetween(0.4, -0.4);
            }
            if (c.tx != null && c.a > 0.8 && strollTo(c, dt, 0.28, c.tx, c.tz)) {
              c.tx = null;
            }
          }
        }
      } else if (c.k === 'marm') {
        if (!c.own) {
          if (c.t < 0) {
            c.on = !c.on;
            c.t = c.on ? randomBetween(3.5, 1.8) : randomBetween(4, 2);
            if (c.on) {
              c.i = (Math.random() * 3) | 0;
              const [x, z] = O.bur[c.i];
              o.position.set(x, 0, z + 0.06);
            }
          }
          if (d < 1) {
            c.on = false;
          }
        }
        c.up = lerp(c.up, c.on ? 1 : 0, ease(9, dt));
        o.visible = c.up > 0.03;
        o.scale.setScalar(0.9);
        o.position.y = -0.42 * (1 - c.up);
        o.rotation.y = Math.sin(clock.now * 1.3) * 0.7;
      } else if (c.k === 'rab') {
        if (c.own) {
          continue;
        }
        if (d < 1.5 && !(c.flee > 0)) {
          c.flee = 2.4;
        }
        if (c.flee > 0) {
          c.flee -= dt;
          strollTo(c, dt, 2.8, c.x + 3.6, c.z - 2.4);
        } else if (c.t < 0) {
          c.t = randomBetween(3, 1);
          c.tx = c.x + randomBetween(1.2, -1.2);
          c.tz = c.z + randomBetween(0.7, -0.7);
        } else if (c.tx != null) {
          strollTo(c, dt, 0.8, c.tx, c.tz);
        }
        const m =
          Math.hypot(o.position.x - (c.lx ?? o.position.x), o.position.z - (c.lz ?? 0)) / Math.max(dt, 0.001);
        c.lx = o.position.x;
        c.lz = o.position.z;
        o.position.y = m > 0.2 ? Math.abs(Math.sin(clock.now * 9)) * 0.12 : 0;
      } else if (c.k === 'eagle') {
        const a = clock.now * 0.16;
        o.position.set(Math.sin(a) * 9, 8.4 + Math.sin(clock.now * 0.4) * 0.5, -15 + Math.cos(a) * 4);
        o.rotation.set(0, a + HALF_PI, 0.28);
        for (const w of u.wg) {
          w.rotation.z =
            w.userData.s * (0.12 + Math.max(0, Math.sin(clock.now * 0.7)) * Math.sin(clock.now * 5) * 0.25);
        }
      } else if (c.k === 'sheep') {
        if (!c.own) {
          if (c.t < 0) {
            c.t = randomBetween(7, 2.5);
            c.tx = clamp(c.hx + randomBetween(1.1, -1.1), -6.1, -2.4);
            c.tz = clamp(c.hz + randomBetween(0.6, -0.6), -5.2, -3.4);
          }
          if (c.tx != null && strollTo(c, dt, 0.34, c.tx, c.tz)) {
            c.tx = null;
          }
        }
        u.head.rotation.x = lerp(
          u.head.rotation.x,
          c.own || c.tx != null ? 0.05 : 0.55 + Math.sin(clock.now * 3 + c.p) * 0.08,
          ease(3, dt),
        );
      } else if (c.k === 'cow') {
        u.head.rotation.x = lerp(
          u.head.rotation.x,
          c.lk > clock.now ? -0.1 : 0.35 + Math.sin(clock.now * 0.6) * 0.25,
          ease(2, dt),
        );
        u.head.rotation.y = lerp(
          u.head.rotation.y,
          c.lk > clock.now && p
            ? clamp(Math.atan2(p.pos.x - o.position.x, p.pos.z - o.position.z) - o.rotation.y, -0.7, 0.7)
            : Math.sin(clock.now * 0.4) * 0.25,
          ease(2, dt),
        );
        u.tail2.rotation.z = Math.sin(clock.now * 2.2) * 0.3;
        if (d < 2.4) {
          c.lk = clock.now + 1;
        }
      } else if (c.k === 'pig') {
        if (!c.own) {
          if (c.t < 0) {
            c.t = randomBetween(8, 3);
            c.tx = -3.6 + randomBetween(0.6, -0.6);
            c.tz = 0.3 + randomBetween(0.3, -0.3);
          }
          if (c.tx != null && strollTo(c, dt, 0.36, c.tx, c.tz)) {
            c.tx = null;
          }
        }
        u.tail2.rotation.x = Math.sin(clock.now * 7) * 0.3;
      } else if (c.k === 'hen') {
        const fl = d < 0.75 || c.flee > 0;
        if (d < 0.75 && !(c.flee > 0)) {
          c.flee = 1.1;
          if (p === session.selectedPet && !(c.vT > clock.now)) {
            c.vT = clock.now + 8;
          }
        }
        if (c.flee > 0) {
          c.flee -= dt;
          strollTo(
            c,
            dt,
            1.7,
            clamp(o.position.x + (p && p.pos.x > o.position.x ? -1 : 1), -0.6, 4),
            clamp(o.position.z - 0.5, -2.7, 0.4),
          );
          o.position.y = Math.abs(Math.sin(clock.now * 15)) * 0.07;
        } else {
          o.position.y = 0;
          if (c.t < 0) {
            c.t = randomBetween(3.4, 1);
            c.tx = clamp(1.7 + randomBetween(1.9, -1.9), -0.4, 3.9);
            c.tz = randomBetween(-0.6, -2.5);
          }
          if (c.tx != null && strollTo(c, dt, 0.42, c.tx, c.tz)) {
            c.tx = null;
          }
        }
        u.bob.rotation.x = !fl && c.tx == null ? Math.max(0, Math.sin(clock.now * 4 + c.p)) * 0.75 : 0;
      } else if (c.k === 'chick') {
        const m = O.crit.find((q) => q.k === 'hen').o.position;
        strollTo(c, dt, 0.95, m.x + Math.cos(c.f * 2.1) * 0.27, m.z - 0.2 + Math.sin(c.f * 2.1) * 0.2);
        o.position.y = 0;
      }
    }
  };
}

export function setup() {
  updateCritters.extend(extendUpdateCritters);
  /* the grass: real blades, bending in the wind */
  /* older places get grass as well */
  for (const k of ['park', 'woods']) {
    const O = OUTINGS[k];
    const m0 = O.mk;
    O.mk = function (g) {
      m0.call(this, g);
      plantGrass(g, g, k === 'woods' ? 2200 : 5600);
    };
  }
  buildGarden.extend(
    (base) =>
      function () {
        base();
        const k = session.outingKey;
        session.outingKey = 'yard';
        plantGrass(gardenGroup, gardenGroup, 3600);
        session.outingKey = k;
      },
  );
}
