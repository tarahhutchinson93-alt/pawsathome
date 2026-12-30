import * as THREE from 'three';
import { pick, randomBetween, vec3 } from '../../core/helpers.js';
import { HALF_PI } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { canvasTexture, treePalette } from '../../engine/renderer.js';
import { cylinder, sphere } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { roomTextures } from '../../house/room-styles.js';
import { ROCK_COLORS } from '../../outings/countryside.js';
import { mushroomModel, ribbon } from '../../outings/hike-trail.js';
import { season } from '../../state/season.js';

export const barkTexture = () =>
  roomTextures.bark ||
  (roomTextures.bark = canvasTexture(
    128,
    256,
    (x) => {
      x.fillStyle = '#7d5a3c';
      x.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 150; i++) {
        x.fillStyle = ['#5f4229', '#96704c', '#6d4d33', '#4d3421'][i % 4];
        x.globalAlpha = 0.65;
        x.fillRect(randomBetween(128), randomBetween(256), randomBetween(4, 1.4), randomBetween(46, 12));
      }
      x.globalAlpha = 1;
    },
    1,
    1,
  ));

export const mossMaterial = (g, x, y, z, s, n = 6) => {
  const m = fabric(season.isWinter ? '#eef4fb' : '#7fa653');
  for (let i = 0; i < n; i++) {
    g.add(
      sphere(
        s * randomBetween(1, 0.55),
        m,
        x + randomBetween(s * 1.3, -s * 1.3),
        y + randomBetween(s * 0.15),
        z + randomBetween(s * 1.5, -s * 1.5),
        1.2,
        0.34,
        1.2,
        10,
      ),
    );
  }
};

export const fallenTree = (s) => {
  const g = new THREE.Group();
  const m = matte('#fff', {
    map: barkTexture(),
  });
  const r = 0.17 * s;
  const l = cylinder(r * 0.9, r * 1.08, 2.5, m, 0, r * 0.92, 0, 18);
  l.rotation.x = HALF_PI;
  g.add(l);
  for (const e of [-1, 1]) {
    const c = new THREE.Mesh(
      new THREE.CircleGeometry(r * (e > 0 ? 1.06 : 0.9), 22),
      matte('#fff', {
        map:
          roomTextures.rings ||
          (roomTextures.rings = canvasTexture(128, 128, (x) => {
            x.fillStyle = '#d9b483';
            x.fillRect(0, 0, 128, 128);
            x.strokeStyle = '#a9794a';
            for (let i = 5; i < 64; i += 7) {
              x.lineWidth = 1.6;
              x.beginPath();
              x.ellipse(64, 64, i, i * 0.95, 0, 0, 7);
              x.stroke();
            }
          })),
      }),
    );
    c.position.set(0, r * 0.92, e * 1.255);
    if (e < 0) {
      c.rotation.y = Math.PI;
    }
    g.add(c);
  }
  for (const [x, z, a, L] of [
    [0.05, -0.75, 0.7, 0.34],
    [-0.05, 0.85, -0.6, 0.26],
    [0.04, 1.05, 0.35, 0.2],
  ]) {
    const b = cylinder(0.02 * s, 0.04 * s, L, m, x, r * 1.7, z, 8);
    b.rotation.set(a * 0.6, 0, -a);
    g.add(b);
  }
  mossMaterial(g, 0, r * 1.75, -0.35, 0.13 * s, 7);
  mossMaterial(g, 0, r * 1.72, 0.75, 0.1 * s, 5);
  if (!season.isWinter) {
    for (let i = 0; i < 3; i++) {
      const q = mushroomModel(0.75 * s, '#d99a5a');
      q.position.set(-r * 0.8, r * 0.35, -0.95 + i * 0.13);
      g.add(q);
    }
  }
  return {
    g,
    h: r * 2,
    w: r,
  };
};

export const rockPile = (s) => {
  const g = new THREE.Group();
  for (const [x, z, q, c] of [
    [0, 0, 0.27, '#a79f93'],
    [0.08, 0.42, 0.21, '#9a9287'],
    [-0.05, -0.42, 0.23, '#b0a89b'],
    [0.18, -0.16, 0.14, '#a49c90'],
    [-0.2, 0.2, 0.12, '#b5ada0'],
    [0.1, 0.78, 0.15, '#a79f93'],
    [0, -0.8, 0.14, '#9a9287'],
  ]) {
    const r = ROCK_COLORS(q * s, c, 0.86);
    r.position.set(x * s, q * s * 0.42, z);
    r.rotation.y = x * 9 + z;
    g.add(r);
  }
  return {
    g,
    h: 0.4 * s,
    w: 0.24 * s,
  };
};

export const creekModel = (s) => {
  const g = new THREE.Group();
  const w = 0.9 * Math.max(0.75, s);
  const pts = [
    [0.25, -4.5],
    [-0.1, -2.6],
    [0.12, -1],
    [0, 0],
    [-0.12, 1.2],
    [0.15, 2.8],
    [0, 4.6],
  ];
  const m = new THREE.MeshStandardMaterial({
    color: season.isWinter ? '#a9d3e3' : '#4fa3bf',
    roughness: 0.12,
    envMapIntensity: 0.8,
  });
  const bank = ribbon(pts, w * 1.45, () => -0.004, {
    m: matte(season.isWinter ? '#cfdce8' : '#8c6a45'),
  });
  bank.renderOrder = 2;
  m.polygonOffset = true;
  m.polygonOffsetFactor = -3;
  m.polygonOffsetUnits = -3;
  const wt = ribbon(pts, w, () => 0.004, {
    m,
  });
  wt.renderOrder = 3;
  g.add(bank, wt);
  const fm = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const fo = [];
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), fm);
    f.rotation.x = -HALF_PI;
    f.scale.set(0.55, 2.2, 1);
    f.position.set(randomBetween(w * 0.3, -w * 0.3), 0.022, -3.5 + i * 0.85);
    f.renderOrder = 4;
    g.add(f);
    fo.push(f);
  }
  for (let i = 0; i < 20; i++) {
    const z = -3.4 + (i >> 1) * 0.72;
    const sd = i % 2 ? 1 : -1;
    if (Math.abs(z) < 0.35) {
      continue;
    }
    const r = ROCK_COLORS(randomBetween(0.13, 0.06), pick(['#b9b2a6', '#a49c90', '#8f887c']), 0.65);
    r.position.set(sd * w * 0.62 + randomBetween(0.06, -0.06), 0.01, z);
    g.add(r);
  }
  g.userData.fo = fo;
  return {
    g,
    h: 0.12,
    w: w * 0.5,
    wet: 1,
  };
};

export const mudPatch = (s) => {
  const g = new THREE.Group();
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 30),
    new THREE.MeshStandardMaterial({
      color: '#5d4029',
      roughness: 0.25,
      envMapIntensity: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  {
    const p = m.geometry.attributes.position;
    for (let i = 1; i < p.count; i++) {
      const a = i * 0.9;
      p.setXY(i, p.getX(i) * (1 + 0.12 * Math.sin(a * 2.3)), p.getY(i) * (1.45 + 0.15 * Math.sin(a * 1.7)));
    }
  }
  m.rotation.x = -HALF_PI;
  m.position.y = 0.02;
  m.renderOrder = 3;
  g.add(m);
  for (let i = 0; i < 8; i++) {
    g.add(
      sphere(
        randomBetween(0.05, 0.025),
        matte('#6f4d32'),
        Math.cos(i * 0.8) * 0.56,
        0.01,
        Math.sin(i * 0.8) * 0.82,
        1.4,
        0.5,
        1.2,
        8,
      ),
    );
  }
  return {
    g,
    h: 0.1,
    w: 0.5,
    mud: 1,
  };
};

export const stileModel = (s) => {
  const g = new THREE.Group();
  const w = wood('#a87f55');
  for (const z of [-1.0, 1.0]) {
    g.add(cylinder(0.05, 0.06, 0.62 * s + 0.12, w, 0, 0.31 * s, z, 10));
  }
  for (const y of [0.17, 0.34]) {
    g.add(
      (() => {
        const r = cylinder(0.033, 0.036, 2.05, w, 0, y * s, 0, 10);
        r.rotation.x = HALF_PI;
        return r;
      })(),
    );
  }
  mossMaterial(g, 0, 0.62 * s + 0.06, -1, 0.05, 3);
  return {
    g,
    h: 0.38 * s,
    w: 0.05,
  };
};

export const leaningTree = (s, H) => {
  const g = new THREE.Group();
  const m = matte('#fff', {
    map: barkTexture(),
  });
  const a = vec3(0.35, -0.05, -2.5);
  const b = vec3(-0.12, H * 1.24, 2.1);
  const l = cylinder(0.075 * s + 0.02, 0.13 * s + 0.02, a.distanceTo(b) + 0.9, m, 0, 0, 0, 14);
  l.position.copy(a).lerp(b, 0.56);
  l.quaternion.setFromUnitVectors(vec3(0, 1, 0), b.clone().sub(a).normalize());
  g.add(l);
  const at = (t) => a.clone().lerp(b, t);
  for (let i = 0; i < 5; i++) {
    const p = at(0.3 + i * 0.15);
    const t = cylinder(0.012, 0.022, 0.42, m, p.x + (i % 2 ? 0.12 : -0.12), p.y + 0.17, p.z, 6);
    t.rotation.z = (i % 2 ? -1 : 1) * 0.7;
    g.add(t);
    if (!season.isWinter) {
      g.add(
        sphere(
          0.16,
          fabric(pick(treePalette())),
          p.x + (i % 2 ? 0.27 : -0.27),
          p.y + 0.32,
          p.z,
          1.1,
          0.75,
          1,
          10,
        ),
      );
    }
  }
  const p = at(0.5);
  mossMaterial(g, p.x, p.y + 0.1, p.z, 0.09, 5);
  const y = cylinder(0.05, 0.07, H * 1.45, m, 0.0, H * 0.7, 2.15, 10);
  g.add(
    y,
    (() => {
      const q = cylinder(0.035, 0.045, 0.4, m, 0.09, H * 1.45, 2.15, 8);
      q.rotation.z = -0.6;
      return q;
    })(),
  );
  return {
    g,
    h: H,
    w: 0.14,
    duck: 1,
  };
};
