/**
 * Making the house yours
 */
import * as THREE from 'three';
import { extensible } from '../core/extensible.js';
import { byId, color, randomBetween, vec3 } from '../core/helpers.js';
import { HALF_PI } from '../core/units.js';
import { matte } from '../engine/materials.js';
import {
  IS_NIGHT,
  canvasTexture,
  hemisphereLight,
  placeAt,
  roomGroup,
  scene,
  sunLight,
} from '../engine/renderer.js';
import { cylinder, extrude, group, roundedBox, sphere, starShape, torus } from '../engine/shapes.js';
import { fabric, wood } from '../engine/surface-materials.js';
import { setScene } from '../game/scenes.js';
import { pets } from '../game/session.js';
import { canPlace, decorNote, drawDecor, recolorItem } from './decorating.js';
import { FURNITURE } from './furniture-catalog.js';
import { EXTRA_GARLANDS, EXTRA_WALL_ART, EXTRA_WINDOW_VIEWS, HANGING_STYLES } from './more-room-styles.js';
import { skyView } from './room-builder.js';
import {
  FLOORS,
  ROOMS,
  STARTING_FURNITURE,
  WALLPAPERS,
  WALL_COLORS,
  floorTexture,
  roomTextures,
  wallTexture,
} from './room-styles.js';
import { ownPets } from './travel.js';
import { isHexColor } from '../pets/body/body-builder.js';
import { Pet } from '../pets/pet.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { decorator } from '../state/decorator.js';
import { graphics } from '../state/graphics.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';
import { chipRow, colorIn, sectionHeading } from '../wardrobe/design-studio.js';

export const hasValidSize = (F) => !F.use || ['rest', 'plant'].includes(F.use);
export const roomName = (k) => (savedGame.homes[k] && savedGame.homes[k].nm) || ROOMS[k].n;

export /* windows: shape, view, and what hangs in front of them */
const WINDOW_STYLES = [
  ['two', 'Classic'],
  ['round', 'Round'],
  ['wide', 'Panorama'],
  ['grid', 'Cottage panes'],
  ['none', 'No windows'],
];

export const WINDOW_VIEWS = [
  ['', 'Garden'],
  ['sea', 'Seaside'],
  ['mount', 'Mountains'],
  ['city', 'City lights'],
  ['space', 'Starry sky'],
];
export const CURTAIN_STYLES = [
  ['', 'Tied back'],
  ['long', 'Long and open'],
  ['shade', 'Roller shade'],
  ['bare', 'Nothing'],
];
export const windowSpots = (h) =>
  h.wn === 'none'
    ? []
    : h.wn === 'wide'
      ? [h.sz ? 0 : -0.25]
      : h.sz
        ? [-roomState.halfWidth * 0.36, roomState.halfWidth * 0.36]
        : [-0.25];
export const viewTextures = {};

export function windowViewTexture(k) {
  if (!k) {
    return skyView();
  }
  return (
    viewTextures[k] ||
    (viewTextures[k] = canvasTexture(512, 384, (c, w, h) => {
      if (EXTRA_WINDOW_VIEWS[k]) {
        EXTRA_WINDOW_VIEWS[k].draw(c, w, h, IS_NIGHT);
        return;
      }
      const g = c.createLinearGradient(0, 0, 0, h);
      const nt = IS_NIGHT || k === 'space';
      const [a, b] = nt
        ? ['#1f2a55', '#5f5f9f']
        : k === 'city'
          ? ['#f3b48f', '#f9e2c4']
          : ['#86c4ec', '#e4f5fb'];
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      if (nt) {
        c.fillStyle = '#fff';
        for (let i = 0; i < (k === 'space' ? 150 : 50); i++) {
          const s = 1 + (i % 4 === 0 ? 1.6 : 0);
          c.fillRect((i * 97) % w, (i * 61) % (k === 'space' ? 384 : 230), s, s);
        }
      }
      const poly = (col, y, am, f, p) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(0, h);
        for (let x = 0; x <= w; x += 6) {
          c.lineTo(x, y - Math.abs(((x / f + p) % 2) - 1) * am - Math.sin(x / 17) * 5);
        }
        c.lineTo(w, h);
        c.fill();
      };
      if (k === 'sea') {
        c.fillStyle = nt ? '#2f4a7f' : '#4aa8cf';
        c.fillRect(0, 200, w, 184);
        for (let i = 0; i < 60; i++) {
          c.fillStyle = '#ffffff44';
          c.fillRect((i * 83) % w, 206 + ((i * 37) % 110), 18 + (i % 5) * 8, 2);
        }
        c.fillStyle = nt ? '#9a8a78' : '#f2dcae';
        c.beginPath();
        c.moveTo(0, h);
        c.lineTo(0, 330);
        c.quadraticCurveTo(250, 290, w, 345);
        c.lineTo(w, h);
        c.fill();
        c.fillStyle = '#fffaf0';
        c.beginPath();
        c.moveTo(330, 208);
        c.lineTo(330, 150);
        c.lineTo(372, 205);
        c.fill();
        c.fillStyle = '#e8604a';
        c.fillRect(312, 208, 62, 9);
      }
      if (k === 'mount') {
        poly(nt ? '#4a5080' : '#a9b9d6', 250, 150, 120, 0.3);
        c.save();
        c.globalCompositeOperation = 'source-atop';
        c.restore();
        poly(nt ? '#3f4a6f' : '#8fa3bf', 290, 110, 90, 1.1);
        poly(nt ? '#33503f' : '#6fa574', 330, 34, 70, 0.2);
        for (let i = 0; i < 22; i++) {
          const x = (i * 61) % w;
          const y = 318 + ((i * 13) % 40);
          c.fillStyle = nt ? '#233c30' : '#3f7a55';
          c.beginPath();
          c.moveTo(x, y - 46);
          c.lineTo(x - 13, y);
          c.lineTo(x + 13, y);
          c.fill();
        }
      }
      if (k === 'city') {
        for (let i = 0; i < 16; i++) {
          const x = i * 34 - 8;
          const H = 120 + ((i * 53) % 130);
          c.fillStyle = nt
            ? ['#2b3158', '#343b66', '#262b4e'][i % 3]
            : ['#c98f86', '#b57f86', '#d9a294'][i % 3];
          c.fillRect(x, h - H, 32, H);
          for (let y = h - H + 10; y < h - 8; y += 16) {
            for (let q = 0; q < 3; q++) {
              c.fillStyle = (i * 7 + y + q * 5) % 3 ? (nt ? '#ffd98a' : '#fff1d8aa') : '#00000022';
              c.fillRect(x + 5 + q * 9, y, 5, 8);
            }
          }
        }
      }
      if (k === 'space') {
        c.fillStyle = '#f0a86a';
        c.beginPath();
        c.arc(370, 130, 52, 0, 7);
        c.fill();
        c.strokeStyle = '#ffe0b0';
        c.lineWidth = 9;
        c.beginPath();
        c.ellipse(370, 130, 86, 20, -0.3, 0, 7);
        c.stroke();
        c.fillStyle = '#f4f0ff';
        c.beginPath();
        c.arc(110, 90, 26, 0, 7);
        c.fill();
        const m = c.createRadialGradient(180, 270, 5, 180, 270, 170);
        m.addColorStop(0, '#c98ae066');
        m.addColorStop(1, '#c98ae000');
        c.fillStyle = m;
        c.fillRect(0, 80, 400, 304);
      }
    }))
  );
}

export const windowPane = extensible(function (h) {
  const m = new THREE.MeshBasicMaterial({
    map: windowViewTexture(h.wv),
  });
  const r = h.wn === 'round';
  const o = new THREE.Mesh(
    r ? new THREE.CircleGeometry(0.98, 48) : new THREE.PlaneGeometry(h.wn === 'wide' ? 4.7 : 2.3, 1.7),
    m,
  );
  return o;
});

export function windowFrame(W, h, wh) {
  if (h.wn === 'round') {
    W.add(
      torus(1, 0.085, wh, 0, 0, 0.04),
      roundedBox(0.055, 1.95, 0.08, 0.02, wh, 0, 0, 0.03),
      roundedBox(1.95, 0.055, 0.08, 0.02, wh, 0, 0, 0.03),
    );
    return true;
  }
  if (h.wn === 'wide') {
    for (const [w, q, a, b] of [
      [4.95, 0.12, 0, 0.88],
      [4.95, 0.12, 0, -0.88],
      [0.12, 1.8, -2.4, 0],
      [0.12, 1.8, 2.4, 0],
      [0.06, 1.7, -0.8, 0],
      [0.06, 1.7, 0.8, 0],
    ]) {
      W.add(roundedBox(w, q, 0.1, 0.02, wh, a, b, 0.04));
    }
    W.add(roundedBox(5.2, 0.09, 0.36, 0.03, wh, 0, -0.97, 0.15));
    return true;
  }
  if (h.wn === 'grid') {
    for (const [w, q, a, b] of [
      [2.5, 0.12, 0, 0.88],
      [2.5, 0.12, 0, -0.88],
      [0.12, 1.8, -1.19, 0],
      [0.12, 1.8, 1.19, 0],
      [0.05, 1.7, -0.4, 0],
      [0.05, 1.7, 0.4, 0],
      [2.3, 0.05, 0, 0.29],
      [2.3, 0.05, 0, -0.29],
    ]) {
      W.add(roundedBox(w, q, 0.1, 0.02, wh, a, b, 0.04));
    }
    return true;
  }
  return false;
}

export function windowCurtains(W, h, cu) {
  const d = h.cs || '';
  const wd = h.wn === 'wide' ? 2.65 : 1.42;
  if (h.wn === 'round' || d === 'bare') {
    return true;
  }
  if (d === 'shade') {
    const m = fabric(cu);
    const L = h.wn === 'wide' ? 4.7 : 2.3;
    W.add(
      roundedBox(L, 0.62, 0.03, 0.012, m, 0, 0.62, 0.13),
      roundedBox(L + 0.04, 0.05, 0.05, 0.02, matte('#fffaf0'), 0, 0.31, 0.13),
      sphere(0.03, matte('#fffaf0'), 0, 0.24, 0.14),
    );
    return true;
  }
  if (d === 'long' || h.wn === 'wide') {
    const cm = fabric(cu);
    cm.side = 2;
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(0.7, d === 'long' ? 3.4 : 2.4, 30, 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        p.setZ(i, Math.sin(p.getX(i) * 38) * 0.055);
      }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, cm);
      m.position.set(s * wd, d === 'long' ? -0.52 : -0.02, 0.2);
      W.add(m);
    }
    const rd = cylinder(0.03, 0.03, wd * 2 + 0.9, wood('#a8683b'), 0, 1.2, 0.2);
    rd.rotation.z = HALF_PI;
    W.add(rd);
    return true;
  }
  return false;
}
/* pictures, including a portrait of whoever you like */

export /* pictures, including a portrait of whoever you like */
const WALL_ART = [
  ['paw', 'Paw print'],
  ['hills', 'Hills'],
  ['fish', 'Fish'],
  ['flower', 'Flowers'],
  ['heart', 'Heart'],
  ['moon', 'Moon'],
  ['shapes', 'Shapes'],
  ['boat', 'Boat'],
  ['none', 'Nothing'],
];

export const DEFAULT_ART = [
  ['paw', 'hills', 'heart'],
  ['paw', 'flower', 'moon'],
];
export const portraitCache = {};

export const artTextureFor = (k) =>
  roomTextures['art' + k] ||
  (roomTextures['art' + k] = canvasTexture(256, 256, (c) => {
    if (EXTRA_WALL_ART[k]) {
      EXTRA_WALL_ART[k].draw(c);
      return;
    }
    const F = (q) => {
      c.fillStyle = q;
    };
    const dot = (q, a, b, r, s = 1) => {
      c.fillStyle = q;
      c.beginPath();
      c.ellipse(a, b, r, r * s, 0, 0, 7);
      c.fill();
    };
    const bg = (q) => {
      F(q);
      c.fillRect(0, 0, 256, 256);
    };
    if (k === 'paw') {
      bg('#f9d7a6');
      dot('#e58b5a', 128, 160, 52, 0.78);
      for (const [a, b] of [
        [60, 116],
        [100, 76],
        [156, 76],
        [196, 116],
      ]) {
        dot('#e58b5a', a, b, 20, 1.3);
      }
    }
    if (k === 'hills') {
      bg('#bfe3f2');
      dot('#fff3c4', 190, 64, 24);
      dot('#a9cf8f', 60, 250, 130, 0.7);
      dot('#86b872', 200, 260, 130, 0.66);
      dot('#6fa35f', 110, 290, 120, 0.6);
    }
    if (k === 'fish') {
      bg('#5fb0c9');
      for (const [a, b, q] of [
        [90, 90, '#f6b24a'],
        [170, 140, '#f07ba0'],
        [100, 190, '#fff4e2'],
      ]) {
        dot(q, a, b, 34, 0.6);
        c.beginPath();
        c.moveTo(a - 28, b);
        c.lineTo(a - 58, b - 20);
        c.lineTo(a - 58, b + 20);
        c.fill();
        dot('#23303a', a + 17, b - 4, 4);
      }
    }
    if (k === 'flower') {
      bg('#f3ead9');
      for (const [a, b, q] of [
        [80, 100, '#e8697a'],
        [165, 80, '#f0a45c'],
        [130, 150, '#9b86d6'],
      ]) {
        F('#6f9a5f');
        c.fillRect(a - 3, b, 6, 256 - b);
        for (let i = 0; i < 6; i++) {
          dot(q, a + Math.cos(i * 1.047) * 20, b + Math.sin(i * 1.047) * 20, 15);
        }
        dot('#f6d25a', a, b, 12);
      }
    }
    if (k === 'heart') {
      bg('#fbdcd5');
      F('#e0687a');
      c.beginPath();
      c.moveTo(128, 205);
      c.bezierCurveTo(20, 130, 50, 50, 128, 96);
      c.bezierCurveTo(206, 50, 236, 130, 128, 205);
      c.fill();
    }
    if (k === 'moon') {
      bg('#3a4478');
      dot('#ffe9a8', 140, 118, 56);
      dot('#3a4478', 164, 104, 48);
      for (let i = 0; i < 14; i++) {
        dot('#fff', (i * 71) % 250, (i * 47) % 250, 2.6);
      }
    }
    if (k === 'shapes') {
      bg('#fbf4e8');
      dot('#e8896a', 90, 100, 50);
      dot('#5f9fb8', 170, 150, 44);
      F('#f0c14e');
      c.fillRect(60, 160, 80, 52);
      F('#33403f');
      c.fillRect(150, 50, 12, 120);
    }
    if (k === 'boat') {
      bg('#cfe6ef');
      F('#4a9fc0');
      c.fillRect(0, 170, 256, 86);
      F('#e8604a');
      c.beginPath();
      c.moveTo(70, 165);
      c.lineTo(190, 165);
      c.lineTo(166, 196);
      c.lineTo(94, 196);
      c.fill();
      F('#fffaf0');
      c.beginPath();
      c.moveTo(128, 60);
      c.lineTo(128, 156);
      c.lineTo(188, 156);
      c.fill();
    }
  }));

/** Takes a picture of a pet from its saved details. Returns a texture; its `image` is a canvas. */
export function photograph(data) {
  try {
    const n = 256;
    const rt = new THREE.WebGLRenderTarget(n, n);
    const sc2 = new THREE.Scene();
    const other = new Pet({
      ...data,
      name: data.name,
    });
    const c = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
    sc2.background = color(
      ['#cfe3ee', '#f9d5d3', '#d3e8d2', '#f3dfb0', '#dcd3ee'][
        (data.name.length + data.name.charCodeAt(0)) % 5
      ],
    );
    sc2.environment = scene.environment;
    const s2 = new THREE.DirectionalLight('#fff0d2', 2.1);
    s2.position.set(-2, 4, 4);
    sc2.add(new THREE.HemisphereLight('#fffaf0', '#d9a878', 1.7), s2, other.root);
    other.yaw = other.wantYaw = 0.28;
    other.pose = 'sit';
    other.look = vec3(0.4, 1, 4);
    for (let i = 0; i < 50; i++) {
      other.update(1 / 30, i / 30);
    }
    other.root.updateMatrixWorld(true);
    const h = other.headPos();
    const s = (other.root.scale.x * other.model.hs) / 0.215;
    c.position.set(h.x + 0.1 * s, h.y + 0.06 * s, h.z + 2.25 * s);
    c.lookAt(h.x, h.y - 0.04 * s, h.z);
    graphics.renderer.setRenderTarget(rt);
    graphics.renderer.render(sc2, c);
    const b = new Uint8Array(n * n * 4);
    graphics.renderer.readRenderTargetPixels(rt, 0, 0, n, n, b);
    graphics.renderer.setRenderTarget(null);
    rt.dispose();
    other.remove();
    const t = canvasTexture(n, n, (x) => {
      const im = x.createImageData(n, n);
      for (let y = 0; y < n; y++) {
        for (let i = 0; i < n; i++) {
          const a = ((n - 1 - y) * n + i) * 4;
          const o = (y * n + i) * 4;
          for (let k = 0; k < 3; k++) {
            const v = b[a + k] / 255;
            im.data[o + k] = 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
          }
          im.data[o + 3] = 255;
        }
      }
      x.putImageData(im, 0, 0);
    });
    return t;
  } catch (e) {
    graphics.renderer.setRenderTarget(null);
    return artTextureFor('paw');
  }
}

export function portrait(id) {
  const pet = pets.find((q) => q.data.id === id);
  if (!pet) {
    return artTextureFor('paw');
  }
  const key = id + JSON.stringify(pet.data.wear) + pet.model.st + pet.data.breed;
  if (portraitCache[id] && portraitCache[id].key === key) {
    return portraitCache[id].t;
  }
  portraitCache[id]?.t.dispose();
  const t = photograph(pet.data);
  portraitCache[id] = { key, t };
  return t;
}

export function wallArt(h, liv) {
  const A = h.ar || DEFAULT_ART[liv ? 0 : 1];
  const P = liv
    ? [
        [-roomState.halfWidth + 1.5, 2.7, 0.78, 0.95],
        [-roomState.halfWidth + 2.55, 3, 0.66, 0.6],
        [roomState.halfWidth - 1.3, 2.85, 0.72, 0.86],
      ]
    : [
        [-roomState.halfWidth + 1.4, 2.8, 0.86, 0.86],
        [-roomState.halfWidth + 2.5, 3.05, 0.6, 0.6],
        [roomState.halfWidth - 1.4, 2.8, 0.74, 0.88],
      ];
  P.forEach(([x, y, w, q], i) => {
    const k = A[i] || 'none';
    if (k === 'none') {
      return;
    }
    const t = k.startsWith('pet:') ? portrait(k.slice(4)) : artTextureFor(k);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, q),
      matte('#fff', {
        map: t,
      }),
    );
    m.geometry.attributes.uv.needsUpdate = true;
    {
      const u = m.geometry.attributes.uv;
      const r = w / q;
      for (let j = 0; j < u.count; j++) {
        if (r < 1) {
          u.setX(j, 0.5 + (u.getX(j) - 0.5) * r);
        } else {
          u.setY(j, 0.5 + (u.getY(j) - 0.5) / r);
        }
      }
    }
    m.position.z = 0.04;
    placeAt(
      roomGroup,
      group(
        roundedBox(w + 0.12, q + 0.12, 0.06, 0.02, wood(h.fr || '#c98d58')),
        roundedBox(w + 0.03, q + 0.03, 0.02, 0.006, matte('#fffaf0'), 0, 0, 0.024),
        m,
      ),
      x,
      y,
      roomState.backZ + 0.06,
    );
  });
}
/* across the top of the wall */

export /* across the top of the wall */
const LIGHT_MOODS = [
  ['', 'Colored bulbs'],
  ['white', 'Warm white'],
  ['star', 'Paper stars'],
  ['flag', 'Bunting'],
  ['leaf', 'Ivy'],
  ['none', 'Nothing'],
];

export function garland(h) {
  const k = h.li || '';
  if (k === 'none') {
    return;
  }
  const n = roomState.halfWidth * 5;
  const cs = k === 'white' ? ['#ffe9b8'] : ['#ffd36b', '#ff9d7a', '#8fd8d8', '#ffe9b8'];
  const bm = cs.map(
    (c) =>
      new THREE.MeshBasicMaterial({
        color: c,
      }),
  );
  const fl = ['#e98f6a', '#f6c86a', '#8ec9cf', '#c9b6e8'].map((c) =>
    matte(c, {
      side: 2,
    }),
  );
  for (let i = 0; i < n; i++) {
    const x = -roomState.halfWidth + 0.2 + i * 0.4;
    const y = 4.12 - 0.2 * Math.abs(Math.sin(i * 0.45));
    if (x > roomState.halfWidth - 0.1) {
      break;
    }
    let b;
    if (EXTRA_GARLANDS[k]) {
      b = EXTRA_GARLANDS[k].build(i);
      if (!b) {
        continue;
      }
    } else if (k === 'flag') {
      const s = new THREE.Shape();
      s.moveTo(-0.15, 0);
      s.lineTo(0.15, 0);
      s.lineTo(0, -0.32);
      s.closePath();
      b = new THREE.Mesh(new THREE.ShapeGeometry(s), fl[i % 4]);
    } else if (k === 'star') {
      if (i % 2) {
        continue;
      }
      b = extrude(
        starShape(0.13),
        0.02,
        new THREE.MeshBasicMaterial({
          color: i % 4 ? '#ffe9a8' : '#fff6e0',
        }),
      );
      b.rotation.z = i;
    } else if (k === 'leaf') {
      b = new THREE.Group();
      for (let q = 0; q < 4; q++) {
        const l = sphere(
          0.075,
          fabric(['#5f9e57', '#7fb56a', '#4f8a4c'][(i + q) % 3]),
          (q - 1.5) * 0.1,
          -0.05 - (q % 2) * 0.09,
          0,
          0.8,
          1.2,
          0.25,
          8,
        );
        l.rotation.z = (q - 1.5) * 0.5;
        b.add(l);
      }
    } else {
      b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bm[i % bm.length]);
    }
    b.position.set(x, y, roomState.backZ + 0.1);
    roomGroup.add(b);
    const s = cylinder(0.006, 0.006, 0.42, matte('#8a7a66'), x + 0.2, y, roomState.backZ + 0.085, 5);
    s.rotation.z = HALF_PI;
    roomGroup.add(s);
  }
}

export function beams(h) {
  if (!h.bm) {
    return;
  }
  const m = wood(h.bm === 'white' ? '#fff3e0' : '#8a5a34');
  for (let i = 0; i < 4; i++) {
    const x = -roomState.halfWidth + roomState.halfWidth * 0.28 + i * roomState.halfWidth * 0.48;
    const b = roundedBox(0.24, 0.26, 5, 0.03, m, x, 4.62, roomState.backZ + 2.4);
    b.castShadow = false;
    roomGroup.add(b);
  }
  roomGroup.add(roundedBox(roomState.halfWidth * 2, 0.2, 0.18, 0.03, m, 0, 4.46, roomState.backZ + 0.14));
}
const CEILING_HEIGHT = 4.75;
const HANGING_DEPTH = 1.35;

/** Things that hang from the ceiling on a thread. */
export function hangingDecorations(home) {
  const style = HANGING_STYLES[home.hg];
  if (!style) {
    return;
  }
  const thread = matte('#cbbba6');
  for (const { x, drop, model } of style.build()) {
    model.position.set(x * roomState.halfWidth, CEILING_HEIGHT - drop, roomState.backZ + HANGING_DEPTH);
    model.traverse((part) => {
      part.castShadow = false;
    });
    roomGroup.add(
      model,
      cylinder(0.006, 0.006, drop, thread, model.position.x, CEILING_HEIGHT - drop / 2, model.position.z, 5),
    );
  }
}
/* the light in the room */

export /* the light in the room */
const ROOM_MOODS = {
  '': ['Natural', null],
  warm: ['Warm glow', '#ffdcae', '#c98a5a', 1.35, '#ffcf96', 1.7],
  rosy: ['Rosy', '#ffdfe6', '#d99aa8', 1.5, '#ffd0cf', 1.8],
  cool: ['Cool morning', '#e6f2ff', '#a9b8cf', 1.75, '#eaf4ff', 2],
  dusk: ['Movie night', '#c9b8e8', '#5a4a78', 1.15, '#e8b8c8', 1.1],
  mint: ['Fresh mint', '#e8fff2', '#a3c9ad', 1.65, '#f6ffe9', 2],
};

export let defaultLightLevels = null;

export function applyRoomMood() {
  if (!defaultLightLevels) {
    defaultLightLevels = [
      hemisphereLight.color.clone(),
      hemisphereLight.groundColor.clone(),
      hemisphereLight.intensity,
      sunLight.color.clone(),
      sunLight.intensity,
    ];
  }
  const h =
    session.place !== 'yard' &&
    (session.mode === 'play' || session.mode === 'decor') &&
    savedGame.homes[session.roomKey];
  const m = h && ROOM_MOODS[h.md];
  if (m && m[1]) {
    hemisphereLight.color.set(m[1]);
    hemisphereLight.groundColor.set(m[2]);
    hemisphereLight.intensity = m[3] * (IS_NIGHT ? 0.92 : 1);
    sunLight.color.set(m[4]);
    sunLight.intensity = m[5] * (IS_NIGHT ? 0.75 : 1);
  } else {
    hemisphereLight.color.copy(defaultLightLevels[0]);
    hemisphereLight.groundColor.copy(defaultLightLevels[1]);
    hemisphereLight.intensity = defaultLightLevels[2];
    sunLight.color.copy(defaultLightLevels[3]);
    sunLight.intensity = defaultLightLevels[4];
  }
}

/** Turns a table of styles into the [key, label] pairs that `chipRow` shows. */
const namedOptions = (styles) => Object.entries(styles).map(([key, { name }]) => [key, name]);

export /* the extra tabs */
function decorMore(h, A, redo, sw) {
  const TR = ['#fffaf0', '#f3e3cc', '#c98d58', '#7a5238', '#5a5663', '#8fb7a3', '#a9c4d6', '#e8b9b0'];
  const own = (id, l, v, f) => {
    const r = createElement('div');
    r.className = 'sw wide';
    let last = v;
    r.append(
      colorIn(
        id,
        l,
        v,
        (c) => {
          last = c;
        },
        () => f(last),
      ),
    );
    return r;
  };
  if (decorator.tab === 'wall') {
    const cu = A.findIndex((q) => q.textContent === 'Curtains');
    A = A.slice(0, cu);
    A.push(
      sectionHeading('Any wall color you like'),
      own('d-wo', 'Wall color, any you like', h.wc, (c) => {
        h.wc = c;
        redo();
      }),
      sectionHeading('Lower wall'),
      ...chipRow(
        'Lower wall style',
        [
          ['', 'Panels'],
          ['plain', 'Smooth'],
          ['tile', 'Tiles'],
          ['none', 'None'],
        ],
        h.ws || '',
        (k) => {
          h.ws = k;
          redo();
        },
      ).slice(0),
      sectionHeading('Lower wall color'),
      sw(
        [...TR, '#5f7f78', '#d98f7a', '#f2c1d1', '#d3e8d2'],
        h.wp,
        (c) => {
          h.wp = c;
          redo();
        },
        'Lower wall color',
      ),
      sectionHeading('Trim color'),
      sw(
        TR,
        h.tr || '#fffaf0',
        (c) => {
          h.tr = c;
          redo();
        },
        'Trim color',
      ),
    );
  }
  if (decorator.tab === 'floor') {
    A.push(
      sectionHeading('Floor tint'),
      sw(
        ['#ffffff', '#f6d9b8', '#d9b48f', '#b98f6f', '#e8d3dc', '#cfe0ea', '#d3e6cf', '#a9a3b5'],
        h.ft || '#ffffff',
        (c) => {
          h.ft = c;
          redo();
        },
        'Floor tint',
      ),
    );
  }
  if (decorator.tab === 'win') {
    A = [
      ...chipRow('Window shape', WINDOW_STYLES, h.wn || 'two', (k) => {
        h.wn = k;
        redo();
      }),
      ...chipRow('View outside', [...WINDOW_VIEWS, ...namedOptions(EXTRA_WINDOW_VIEWS)], h.wv || '', (k) => {
        h.wv = k;
        redo();
      }),
      ...chipRow('Curtain style', CURTAIN_STYLES, h.cs || '', (k) => {
        h.cs = k;
        redo();
      }),
      sectionHeading('Curtain color'),
      sw(
        [
          '#f0915f',
          '#9b86c9',
          '#f2b84b',
          '#e0645c',
          '#7fae6a',
          '#5f9fb8',
          '#f3a9bd',
          '#fff1dc',
          '#5a5663',
          '#3f6f6a',
        ],
        h.cu,
        (c) => {
          h.cu = c;
          redo();
        },
        'Curtains',
      ),
      sectionHeading('Any curtain color you like'),
      own('d-co', 'Curtain color, any you like', h.cu, (c) => {
        h.cu = c;
        redo();
      }),
    ];
  }
  if (decorator.tab === 'more') {
    const nm = document.createElement('input');
    nm.type = 'text';
    nm.maxLength = 18;
    nm.value = h.nm || '';
    nm.placeholder = ROOMS[session.roomKey].n;
    nm.id = 'd-nm';
    nm.className = 'wide';
    nm.setAttribute('aria-label', 'Room name');
    nm.onchange = () => {
      const v = nm.value.replace(/[^\p{L}\p{N} '’&-]/gu, '').trim();
      if (v) {
        h.nm = v;
      } else {
        delete h.nm;
      }
      saveGame();
      drawDecor();
    };
    const liv = session.roomKey === 'living';
    const cur = h.ar || DEFAULT_ART[liv ? 0 : 1];
    const L = [
      ...WALL_ART.slice(0, -1),
      ...namedOptions(EXTRA_WALL_ART),
      ...ownPets()
        .slice(0, 6)
        .map((p) => ['pet:' + p.data.id, p.data.name + '’s portrait']),
      WALL_ART[WALL_ART.length - 1],
    ];
    A = [
      sectionHeading('Name this room'),
      nm,
      ...chipRow(
        'Light in the room',
        Object.entries(ROOM_MOODS).map(([k, v]) => [k, v[0]]),
        h.md || '',
        (k) => {
          h.md = k;
          redo();
        },
      ),
      ...chipRow(
        'Along the ceiling',
        [...LIGHT_MOODS.slice(0, -1), ...namedOptions(EXTRA_GARLANDS), LIGHT_MOODS.at(-1)],
        h.li || '',
        (k) => {
          h.li = k;
          redo();
        },
      ),
      ...chipRow(
        'Hanging from above',
        [['', 'Nothing'], ...namedOptions(HANGING_STYLES)],
        h.hg || '',
        (k) => {
          h.hg = k;
          redo();
        },
      ),
      ...chipRow(
        'Ceiling beams',
        [
          ['', 'None'],
          ['dark', 'Dark wood'],
          ['white', 'White'],
        ],
        h.bm || '',
        (k) => {
          h.bm = k;
          redo();
        },
      ),
      ...[0, 1, 2].flatMap((i) =>
        chipRow('Picture ' + (i + 1), L, cur[i] || 'none', (k) => {
          h.ar = [...cur];
          h.ar[i] = k;
          redo();
        }),
      ),
      sectionHeading('Picture frames'),
      sw(
        ['#c98d58', '#7a5238', '#fffaf0', '#33303f', '#d9b25a', '#e8b9b0'],
        h.fr || '#c98d58',
        (c) => {
          h.fr = c;
          redo();
        },
        'Frame color',
      ),
    ];
  }
  return A;
}

export function itemMore(it) {
  const A = [
    colorIn(
      'd-ic',
      it.F.n + ', any color you like',
      isHexColor(it.a[5]) ? it.a[5] : it.F.cols[it.a[4] | 0] || '#cccccc',
      () => {},
      () => {
        it.a[5] = byId('d-ic').value;
        recolorItem();
      },
    ),
  ];
  if (hasValidSize(FURNITURE[it.k]) && !FURNITURE[it.k].one) {
    for (const [v, n] of [
      [0.8, 'S'],
      [1, 'M'],
      [1.2, 'L'],
    ]) {
      const b = createElement(
        'button',
        n,
        () => {
          const o = it.a[6];
          it.a[6] = v;
          recolorItem();
          if (canPlace(decorator.selected)) {
            it.a[6] = o;
            recolorItem();
            decorNote('No room for that size here');
          }
        },
        (it.a[6] || 1) === v,
      );
      b.className = 'szb';
      b.setAttribute(
        'aria-label',
        'Size ' +
          {
            S: 'small',
            M: 'medium',
            L: 'large',
          }[n],
      );
      A.push(b);
    }
  }
  return A;
}

/** Runs once at start-up, in the order listed in app/features.js. */
const moreRooms = {
  patio: {
    n: 'Patio',
    p: 90,
    wall: 'lattice',
    wc: '#a9cfc2',
    floor: 'white',
    cu: '#fff1dc',
    extras: { wn: 'wide', cs: 'bare', li: 'white', hg: 'baskets', bm: 'white', ft: '#e6c39a' },
  },
  den: {
    n: 'Reading den',
    p: 120,
    wall: 'plank',
    wc: '#5f7f78',
    floor: 'herring',
    cu: '#d9a441',
  },
  cafe: {
    n: 'Pet café',
    p: 140,
    wall: 'plaid',
    wc: '#f3d9c9',
    floor: 'terrazzo',
    cu: '#7fae9a',
  },
};

export function setup() {
  Object.assign(ROOMS, moreRooms);
  Object.assign(STARTING_FURNITURE, {
    patio: [
      ['rattansofa', -2.9, -1.6, 0.16, 1],
      ['parasoltable', 2.7, -1.35, 0, 1],
      ['planters', 0.1, -2.15, 0, 0],
      ['lanterns', -4.6, -1.6, 0.4, 0],
      ['outdoorrug', 0, 0.75, 0, 0],
    ],
    den: [
      ['chair', -2.9, -1.7, 0.3, 1],
      ['shelf', 3, -2.25, 0, 2],
      ['fire', 0.3, -2.1, 0, 0],
      ['rug2', 0.2, 0.85, 0, 2],
      ['lamp', -3.9, -2.2, 0, 0],
      ['cushion', 3, -0.4, 0, 1],
    ],
    cafe: [
      ['table', -3, -1.7, 0, 1],
      ['table', 3.1, -1.7, 0, 0],
      ['plant', -4.2, -2.15, 0, 1],
      ['bubbler', 1.3, -2.1, 0, 1],
      ['rug', 0, 0.75, 0, 3],
    ],
  });
  WALLPAPERS.push(
    ['plank', 'Shiplap'],
    ['plaid', 'Plaid'],
    ['wave', 'Waves'],
    ['diamond', 'Diamonds'],
    ['bloom', 'Big blooms'],
    ['moon', 'Moons and stars'],
    ['bone', 'Bones'],
    ['kitty', 'Cat faces'],
    ['rain', 'Rainbows'],
    ['wood2', 'Wood panels'],
    ['duo', 'Two-tone'],
    ['speckle', 'Speckled'],
  );
  WALL_COLORS.push('#fffaf2', '#c9b8e8', '#8fb7a3', '#d98f7a', '#3f4a5f', '#7a5a4a', '#f2c1d1', '#a9d0c4');
  FLOORS.push(
    ['herring', 'Herringbone'],
    ['parquet', 'Parquet'],
    ['terrazzo', 'Terrazzo'],
    ['marble', 'Marble'],
    ['terra', 'Terracotta'],
    ['hexa', 'Hexagon tiles'],
    ['cork', 'Cork'],
    ['white', 'White boards'],
  );
  {
    wallTexture.extend(
      (base) =>
        function (id, c) {
          const k = 'w' + id + c;
          if (
            roomTextures[k] ||
            ![
              'plank',
              'plaid',
              'wave',
              'diamond',
              'bloom',
              'moon',
              'bone',
              'kitty',
              'rain',
              'wood2',
              'duo',
              'speckle',
            ].includes(id)
          ) {
            return base(id, c);
          }
          return (roomTextures[k] = canvasTexture(
            256,
            256,
            (x) => {
              const b = color(c);
              const l = (m, h) => '#' + b.clone().lerp(color(h), m).getHexString();
              const dk2 = l(0.26, '#7a3d1f');
              const w = l(0.6, '#ffffff');
              x.fillStyle = c;
              x.fillRect(0, 0, 256, 256);
              const G = (n, f) => {
                const s = 256 / n;
                for (let i = 0; i < n; i++) {
                  for (let j = 0; j < n; j++) {
                    x.save();
                    x.translate(i * s + s / 2, (j * s + (i % 2 ? s * 0.75 : s * 0.25)) % 256);
                    f(i, j);
                    x.restore();
                  }
                }
              };
              const dot = (a, b, r, q = 1) => {
                x.beginPath();
                x.ellipse(a, b, r, r * q, 0, 0, 7);
                x.fill();
              };
              if (id === 'plank') {
                for (let i = 0; i < 6; i++) {
                  x.fillStyle = i % 2 ? l(0.04, '#000') : l(0.05, '#fff');
                  x.fillRect(0, i * 42.7, 256, 42.7);
                  x.fillStyle = l(0.3, '#2a1a0c');
                  x.fillRect(0, i * 42.7, 256, 2);
                  for (let q = 0; q < 9; q++) {
                    x.fillStyle = '#00000009';
                    x.fillRect(randomBetween(256), i * 42.7 + randomBetween(38), randomBetween(120, 40), 1);
                  }
                }
              }
              if (id === 'wood2') {
                for (let i = 0; i < 8; i++) {
                  x.fillStyle = i % 2 ? l(0.1, '#2a1406') : l(0.05, '#fff');
                  x.fillRect(i * 32, 0, 32, 256);
                  x.fillStyle = l(0.45, '#1f0f04');
                  x.fillRect(i * 32, 0, 1.6, 256);
                  for (let q = 0; q < 8; q++) {
                    x.strokeStyle = '#2a140616';
                    x.beginPath();
                    const a = i * 32 + 3 + q * 3.6;
                    x.moveTo(a, 0);
                    x.bezierCurveTo(a + 3, 90, a - 3, 170, a, 256);
                    x.stroke();
                  }
                }
              }
              if (id === 'plaid') {
                x.globalAlpha = 0.45;
                for (let i = 0; i < 4; i++) {
                  x.fillStyle = w;
                  x.fillRect(i * 64, 0, 26, 256);
                  x.fillRect(0, i * 64, 256, 26);
                  x.fillStyle = dk2;
                  x.fillRect(i * 64 + 40, 0, 5, 256);
                  x.fillRect(0, i * 64 + 40, 256, 5);
                }
                x.globalAlpha = 1;
              }
              if (id === 'wave') {
                for (let j = 0; j < 8; j++) {
                  x.strokeStyle = j % 2 ? w : dk2;
                  x.globalAlpha = 0.6;
                  x.lineWidth = 6;
                  x.beginPath();
                  for (let a = 0; a <= 256; a += 4) {
                    x.lineTo(a, j * 32 + 16 + Math.sin((a / 256) * Math.PI * 8) * 9);
                  }
                  x.stroke();
                  x.globalAlpha = 1;
                }
              }
              if (id === 'diamond') {
                for (let i = 0; i < 4; i++) {
                  for (let j = 0; j < 4; j++) {
                    x.fillStyle = (i + j) % 2 ? l(0.14, '#4a2a10') : l(0.35, '#fff');
                    x.beginPath();
                    const a = i * 64 + 32;
                    const q = j * 64 + 32;
                    x.moveTo(a, q - 32);
                    x.lineTo(a + 32, q);
                    x.lineTo(a, q + 32);
                    x.lineTo(a - 32, q);
                    x.fill();
                  }
                }
              }
              if (id === 'bloom') {
                G(3, (i, j) => {
                  x.rotate(i + j * 2);
                  x.fillStyle = l(0.3, '#6f9a5f');
                  for (let q = 0; q < 3; q++) {
                    x.rotate(2.1);
                    dot(0, 31, 8, 2);
                  }
                  x.fillStyle = [l(0.55, '#f29ab0'), l(0.6, '#fff4e0'), l(0.55, '#f0a45c')][(i + j) % 3];
                  for (let q = 0; q < 6; q++) {
                    x.rotate(1.047);
                    dot(0, 14, 9, 1.25);
                  }
                  x.fillStyle = '#e8b84a';
                  dot(0, 0, 7);
                });
              }
              if (id === 'moon') {
                G(4, (i, j) => {
                  if ((i + j) % 2) {
                    x.fillStyle = l(0.7, '#ffe9a8');
                    dot(0, 0, 12);
                    x.fillStyle = c;
                    dot(5, -3, 10);
                  } else {
                    x.fillStyle = w;
                    for (let q = 0; q < 4; q++) {
                      x.rotate(HALF_PI);
                      x.beginPath();
                      x.moveTo(0, -9);
                      x.lineTo(2, 0);
                      x.lineTo(-2, 0);
                      x.fill();
                    }
                  }
                });
              }
              if (id === 'bone') {
                G(4, (i, j) => {
                  x.rotate(((i * 3 + j) % 4) * 0.8);
                  x.fillStyle = w;
                  x.fillRect(-10, -3, 20, 6);
                  for (const [a, q] of [
                    [-10, -4],
                    [-10, 4],
                    [10, -4],
                    [10, 4],
                  ]) {
                    dot(a, q, 5);
                  }
                });
              }
              if (id === 'kitty') {
                G(4, (i, j) => {
                  x.fillStyle = (i + j) % 2 ? dk2 : w;
                  dot(0, 2, 12, 0.86);
                  for (const s of [-1, 1]) {
                    x.beginPath();
                    x.moveTo(s * 11, -2);
                    x.lineTo(s * 10, -15);
                    x.lineTo(s * 2, -8);
                    x.fill();
                  }
                  x.fillStyle = c;
                  dot(-4, 1, 1.7);
                  dot(4, 1, 1.7);
                  dot(0, 5, 1.4, 0.7);
                });
              }
              if (id === 'rain') {
                G(3, () => {
                  for (const [r, q] of [
                    [24, '#ee8f7a'],
                    [19, '#f4c36a'],
                    [14, '#9ccf9a'],
                    [9, '#8fb9e0'],
                  ]) {
                    x.strokeStyle = q;
                    x.lineWidth = 5;
                    x.beginPath();
                    x.arc(0, 10, r, Math.PI, 0);
                    x.stroke();
                  }
                  x.fillStyle = '#fff';
                  for (const s of [-1, 1]) {
                    dot(s * 18, 12, 7);
                    dot(s * 24, 13, 5);
                    dot(s * 12, 13, 5);
                  }
                });
              }
              if (id === 'duo') {
                x.fillStyle = l(0.35, '#5a3a22');
                x.fillRect(0, 150, 256, 106);
                x.fillStyle = w;
                x.fillRect(0, 146, 256, 5);
              }
              if (id === 'speckle') {
                for (let i = 0; i < 260; i++) {
                  x.fillStyle = [w, dk2, l(0.4, '#d9a441'), l(0.4, '#5f8fa8')][i % 4];
                  dot(randomBetween(256), randomBetween(256), randomBetween(3.2, 1), randomBetween(1, 0.6));
                }
              }
              for (let i = 0; i < 1400; i++) {
                x.fillStyle = i % 2 ? '#ffffff0d' : '#0000000a';
                x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
              }
            },
            1,
            1,
          ));
        },
    );
    floorTexture.extend(
      (base) =>
        function (id) {
          const k = 'f' + id;
          if (
            roomTextures[k] ||
            !['herring', 'parquet', 'terrazzo', 'marble', 'terra', 'hexa', 'cork', 'white'].includes(id)
          ) {
            return base(id);
          }
          return (roomTextures[k] = canvasTexture(
            512,
            512,
            (x) => {
              const H = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
              const gr = (w, h, b) => {
                for (let q = 0; q < 5; q++) {
                  x.strokeStyle = H(24, 45, b - 14, 0.28);
                  x.beginPath();
                  x.moveTo(0, (h * (q + 0.5)) / 5);
                  x.bezierCurveTo(
                    w * 0.3,
                    (h * (q + 0.8)) / 5,
                    w * 0.6,
                    (h * (q + 0.2)) / 5,
                    w,
                    (h * (q + 0.5)) / 5,
                  );
                  x.stroke();
                }
              };
              if (id === 'herring') {
                x.fillStyle = '#9a6a3c';
                x.fillRect(0, 0, 512, 512);
                for (let i = -2; i < 10; i++) {
                  for (let j = -4; j < 12; j++) {
                    for (const s of [0, 1]) {
                      x.save();
                      x.translate(i * 128 + (s ? 64 : 0), j * 45.25 * 1.0 + (s ? 0 : 0));
                      x.rotate(s ? -0.785 : 0.785);
                      const L = 54 + ((i * 7 + j * 5 + s * 3) % 9);
                      x.fillStyle = H(28, 44, L);
                      x.fillRect(0, 0, s ? 90.5 : 90.5, 31);
                      gr(90, 31, L);
                      x.strokeStyle = '#5a381c88';
                      x.lineWidth = 1.4;
                      x.strokeRect(0, 0, 90.5, 31);
                      x.restore();
                    }
                  }
                }
              }
              if (id === 'parquet') {
                for (let i = 0; i < 4; i++) {
                  for (let j = 0; j < 4; j++) {
                    for (let q = 0; q < 4; q++) {
                      const v = (i + j) % 2;
                      const L = 56 + ((i * 5 + j * 3 + q * 7) % 10);
                      x.save();
                      x.translate(i * 128 + (v ? q * 32 : 0), j * 128 + (v ? 0 : q * 32));
                      x.fillStyle = H(26, 46, L);
                      if (v) {
                        x.fillRect(0, 0, 32, 128);
                        x.translate(32, 0);
                        x.rotate(HALF_PI);
                      } else {
                        x.fillRect(0, 0, 128, 32);
                      }
                      gr(128, 32, L);
                      x.strokeStyle = '#5a381c77';
                      x.lineWidth = 1.4;
                      x.strokeRect(0, 0, 128, 32);
                      x.restore();
                    }
                  }
                }
              }
              if (id === 'terrazzo') {
                x.fillStyle = '#ddd3c6';
                x.fillRect(0, 0, 512, 512);
                for (let i = 0; i < 620; i++) {
                  x.fillStyle = ['#d99a86', '#8fb0a8', '#d9b56a', '#7f8a9a', '#e8c9bb', '#b9a99a'][i % 6];
                  x.save();
                  x.translate(randomBetween(512), randomBetween(512));
                  x.rotate(randomBetween(6));
                  x.beginPath();
                  const r = randomBetween(9, 2);
                  for (let q = 0; q < 5; q++) {
                    x.lineTo(
                      Math.cos(q * 1.26) * r * randomBetween(1.2, 0.6),
                      Math.sin(q * 1.26) * r * randomBetween(1.2, 0.6),
                    );
                  }
                  x.fill();
                  x.restore();
                }
              }
              if (id === 'marble') {
                for (let i = 0; i < 2; i++) {
                  for (let j = 0; j < 2; j++) {
                    x.fillStyle = (i + j) % 2 ? '#e2dfda' : '#d3cfca';
                    x.fillRect(i * 256, j * 256, 256, 256);
                  }
                }
                for (let i = 0; i < 26; i++) {
                  x.strokeStyle = '#8a8f9a' + (i % 3 ? '22' : '44');
                  x.lineWidth = randomBetween(3, 0.6);
                  x.beginPath();
                  let a = randomBetween(512);
                  let b = randomBetween(512);
                  x.moveTo(a, b);
                  for (let q = 0; q < 7; q++) {
                    a += randomBetween(70, -20);
                    b += randomBetween(50, -50);
                    x.lineTo(a, b);
                  }
                  x.stroke();
                }
                x.strokeStyle = '#cfcac4';
                x.lineWidth = 3;
                for (let i = 0; i < 2; i++) {
                  for (let j = 0; j < 2; j++) {
                    x.strokeRect(i * 256, j * 256, 256, 256);
                  }
                }
              }
              if (id === 'terra') {
                for (let i = 0; i < 4; i++) {
                  for (let j = 0; j < 4; j++) {
                    x.fillStyle = H(17 + ((i * 3 + j) % 5), 50, 56 + ((i * 5 + j * 7) % 9));
                    x.fillRect(i * 128, j * 128, 128, 128);
                    for (let q = 0; q < 60; q++) {
                      x.fillStyle = q % 2 ? '#ffffff10' : '#5a240c14';
                      x.fillRect(
                        i * 128 + randomBetween(120),
                        j * 128 + randomBetween(120),
                        randomBetween(8, 2),
                        randomBetween(6, 2),
                      );
                    }
                    x.strokeStyle = '#d9c3a8';
                    x.lineWidth = 7;
                    x.strokeRect(i * 128, j * 128, 128, 128);
                  }
                }
              }
              if (id === 'hexa') {
                x.fillStyle = '#d9d2c6';
                x.fillRect(0, 0, 512, 512);
                const r = 36.9;
                for (let i = -1; i < 10; i++) {
                  for (let j = -1; j < 9; j++) {
                    const a = i * (512 / 8);
                    const b = j * 64 + (i % 2 ? 32 : 0);
                    x.fillStyle =
                      (i * 2 + j) % 5 === 0 ? '#8fb7b2' : (i + j * 3) % 7 === 0 ? '#e8b9a0' : '#fbf7ef';
                    x.beginPath();
                    for (let q = 0; q < 6; q++) {
                      x.lineTo(a + Math.cos(q * 1.047) * r * 1.1, b + Math.sin(q * 1.047) * r * 0.97);
                    }
                    x.closePath();
                    x.fill();
                  }
                }
              }
              if (id === 'cork') {
                x.fillStyle = '#cfa26c';
                x.fillRect(0, 0, 512, 512);
                for (let i = 0; i < 5200; i++) {
                  x.fillStyle = ['#b98a54', '#dfb681', '#a87843', '#e8c592'][i % 4];
                  x.fillRect(
                    randomBetween(512),
                    randomBetween(512),
                    randomBetween(6, 1),
                    randomBetween(5, 1),
                  );
                }
              }
              if (id === 'white') {
                for (let i = 0; i < 8; i++) {
                  let a = -((i * 137) % 200);
                  while (a < 512) {
                    const l = 170 + ((i * 53 + a * 7) % 90);
                    const L = 78 + ((i * 31 + a * 3) % 7) - 3;
                    x.fillStyle = H(38, 22, L);
                    x.fillRect(a, i * 64, l, 64);
                    x.save();
                    x.translate(a, i * 64);
                    gr(l, 64, L - 4);
                    x.restore();
                    x.fillStyle = '#8a7a6666';
                    x.fillRect(a, i * 64, 1.6, 64);
                    x.fillRect(a, i * 64, l, 1.6);
                    a += l;
                  }
                }
              }
              const n = id === 'cork' ? 0 : 4000;
              for (let i = 0; i < n; i++) {
                x.fillStyle = i % 2 ? '#ffffff12' : '#3a1c080e';
                x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
              }
            },
            1,
            1,
          ));
        },
    );
  }
  /* windows: shape, view, and what hangs in front of them */
  setScene.extend(
    (base) =>
      function () {
        base();
        applyRoomMood();
      },
  );
  /* the extra tabs */
}
