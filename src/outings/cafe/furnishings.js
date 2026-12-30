/** The café building and everything on its terrace. */
import * as THREE from 'three';
import { CAFE } from '../../config/cafe.js';
import { pick, vec3 } from '../../core/helpers.js';
import { HALF_PI, TAU } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { canvasTexture, placeAt } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { signBoard } from '../scenery-kit.js';
import { flowerModel } from '../../wardrobe/base-items.js';
import { glossy } from '../../wardrobe/party-items.js';

const CORAL = '#e8735f';
const CREAM = '#fff6e6';
const TEAL = '#5f9ea0';

/** Where things stand, used by both the scenery and the activities. */
export const COUNTER = { x: 0, z: -3.5, top: 0.92 };
export const TABLES = [
  { x: -2.7, z: -1.15 },
  { x: 2.7, z: -1.15 },
];
/** Low trays beside the tables, one per seat, so pets of every size can reach. */
export const SEAT_OFFSET = 0.98;
export const BALL_PIT = { x: -7.7, z: -2.2, radius: 1.05, height: 0.34 };
export const CUSHION_NEST = { x: 6.1, z: -2.35 };
export const JUKEBOX = { x: 8.5, z: -2.8 };
export const FRIEND_WALL = { x: 3.4, z: -4.42 };
export const CAT_SHELVES = [
  [-4.9, 0.62, -4.0],
  [-4.1, 1.15, -4.0],
  [-4.95, 1.7, -4.0],
];

function shopWindow(width) {
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 1.35),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(256, 160, (context) => {
        const glow = context.createLinearGradient(0, 0, 0, 160);
        glow.addColorStop(0, '#ffdf9e');
        glow.addColorStop(1, '#f3b878');
        context.fillStyle = glow;
        context.fillRect(0, 0, 256, 160);
        context.fillStyle = '#a86a40';
        for (const y of [52, 104]) context.fillRect(0, y, 256, 5);
        for (let i = 0; i < 15; i++) {
          context.fillStyle = ['#e8735f', '#5f9ea0', '#fff6e6', '#f6c544', '#c9b6e8'][i % 5];
          const y = i % 2 ? 52 : 104;
          const height = 14 + ((i * 7) % 16);
          context.fillRect(10 + i * 16.5, y - height, 11, height);
        }
        context.fillStyle = '#ffffff44';
        context.beginPath();
        context.moveTo(30, 0);
        context.lineTo(86, 0);
        context.lineTo(20, 160);
        context.lineTo(-36, 160);
        context.fill();
      }),
    }),
  );
  const frame = matte(CREAM);
  return group(
    glass,
    roundedBox(width + 0.16, 0.1, 0.1, 0.02, frame, 0, 0.7, 0.03),
    roundedBox(width + 0.3, 0.1, 0.24, 0.02, frame, 0, -0.72, 0.09),
    ...[-width / 2, 0, width / 2].map((x) => roundedBox(0.09, 1.45, 0.1, 0.02, frame, x, 0, 0.03)),
  );
}

function awning(width) {
  const cloth = group();
  const stripes = Math.round(width / 0.4);
  for (let i = 0; i < stripes; i++) {
    const x = -width / 2 + (i + 0.5) * (width / stripes);
    const stripe = roundedBox(width / stripes, 0.04, 1.15, 0.01, matte(i % 2 ? CREAM : CORAL), x, 0, 0.5);
    const scallop = cylinder(
      width / stripes / 2,
      width / stripes / 2,
      0.03,
      matte(i % 2 ? CREAM : CORAL),
      x,
      -0.02,
      1.07,
      16,
    );
    scallop.rotation.x = HALF_PI;
    cloth.add(stripe, scallop);
  }
  cloth.rotation.x = 0.42;
  return cloth;
}

export function cafeBuilding() {
  const wall = matte('#f6dcc2');
  const width = CAFE.halfWidth * 2 - 3;
  const model = group(
    roundedBox(width, 3.5, 0.3, 0.04, wall, 0, 1.75, -0.16),
    roundedBox(width + 0.05, 0.5, 0.36, 0.03, matte(TEAL), 0, 0.25, -0.15),
    roundedBox(width + 0.4, 0.22, 0.6, 0.05, matte(CREAM), 0, 3.55, -0.1),
    roundedBox(5.2, 0.72, 0.12, 0.1, matte(TEAL), 0, 3.02, 0.1),
  );
  const sign = signBoard('The Corner Café', 4.7, 0.52, { background: TEAL, ink: '#fff6e0' });
  sign.position.set(0, 3.02, 0.166);
  const left = shopWindow(2.1);
  left.position.set(-6.6, 1.7, 0.02);
  const right = shopWindow(2);
  right.position.set(6.6, 1.7, 0.02);
  const cover = awning(5.4);
  cover.position.set(0, 2.62, 0.02);
  // the serving hatch, warm and lit from inside
  const hatch = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.25),
    new THREE.MeshBasicMaterial({ color: '#f8cf8e' }),
  );
  hatch.position.set(0, 1.62, 0.01);
  model.add(sign, left, right, cover, hatch, ...shelfOfCups());
  for (const side of [-1, 1])
    model.add(roundedBox(0.12, 1.35, 0.16, 0.03, matte(CREAM), side * 2.25, 1.62, 0.04));
  return model;
}

function shelfOfCups() {
  const cups = [roundedBox(4, 0.05, 0.16, 0.02, wood('#a8683b'), 0, 1.72, 0.1)];
  for (let i = 0; i < 13; i++)
    cups.push(
      cylinder(
        0.075,
        0.055,
        0.12 + (i % 3) * 0.03,
        matte(['#e8735f', '#fff6e6', '#5f9ea0', '#f6c544'][i % 4]),
        -1.8 + i * 0.3,
        1.82,
        0.1,
        14,
      ),
    );
  return cups;
}

export function serviceCounter() {
  const model = group(
    roundedBox(4.4, COUNTER.top - 0.08, 0.6, 0.05, matte(TEAL), 0, (COUNTER.top - 0.08) / 2, 0),
    roundedBox(4.6, 0.08, 0.74, 0.03, wood('#c98d58'), 0, COUNTER.top - 0.04, 0),
  );
  for (let i = 0; i < 9; i++)
    model.add(roundedBox(0.42, 0.62, 0.03, 0.02, matte(CREAM), -1.92 + i * 0.48, 0.42, 0.3));
  // coffee machine, bell and a dome of cakes
  model.add(
    roundedBox(0.62, 0.42, 0.4, 0.06, glossy('#c9d2d8', 0.25), -1.55, COUNTER.top + 0.21, -0.05),
    roundedBox(0.66, 0.1, 0.44, 0.04, glossy(CORAL, 0.4), -1.55, COUNTER.top + 0.46, -0.05),
    cylinder(0.05, 0.05, 0.1, matte('#3f4a55'), -1.55, COUNTER.top + 0.14, 0.19, 12),
    cylinder(0.22, 0.24, 0.03, glossy(CREAM, 0.3), 1.5, COUNTER.top + 0.015, 0, 26),
    sphere(0.055, glossy('#f0c14e', 0.2), 0.62, COUNTER.top + 0.03, 0.1, 1, 0.75, 1, 14),
    sphere(0.012, glossy('#f0c14e', 0.2), 0.62, COUNTER.top + 0.08, 0.1),
  );
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * TAU;
    const cake = cakeSlice(i);
    cake.position.set(1.5 + Math.cos(turn) * 0.12, COUNTER.top + 0.03, Math.sin(turn) * 0.12);
    model.add(cake);
  }
  model.add(
    sphere(
      0.24,
      new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, roughness: 0.05 }),
      1.5,
      COUNTER.top + 0.05,
      0,
      1,
      1,
      1,
      24,
    ),
  );
  return model;
}

const cakeSlice = (i) =>
  group(
    cylinder(0.05, 0.04, 0.05, fabric('#d9a066'), 0, 0.025, 0, 12),
    sphere(
      0.05,
      matte(['#f7a8bb', '#fff6e6', '#b8dcae', '#f6d27a', '#c9b6e8'][i % 5]),
      0,
      0.065,
      0,
      1,
      0.7,
      1,
      12,
    ),
  );

export function terraceTable(color) {
  const top = matte(color);
  const model = group(
    cylinder(0.46, 0.44, 0.05, top, 0, 0.36, 0, 36),
    cylinder(0.05, 0.05, 0.34, matte('#4a5560'), 0, 0.18, 0, 12),
    cylinder(0.24, 0.28, 0.035, matte('#4a5560'), 0, 0.018, 0, 24),
    cylinder(0.045, 0.035, 0.1, glossy('#5fa9c8', 0.3), 0, 0.43, 0, 14),
  );
  for (let i = 0; i < 3; i++) {
    const bloom = flowerModel(['#f29ab0', '#f6c544', '#fff4e0'][i], 0.05);
    bloom.position.set(Math.cos(i * 2.1) * 0.05, 0.54 + i * 0.03, Math.sin(i * 2.1) * 0.05);
    bloom.rotation.x = -0.6;
    model.add(bloom);
  }
  // a parasol, tall enough not to hide anybody
  model.add(cylinder(0.022, 0.022, 2.2, wood('#c98d58'), 0, 1.4, -0.3, 10));
  for (let i = 0; i < 10; i++) {
    const slice = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 0.42, 1, 1, true, (i / 10) * TAU, TAU / 10),
      matte(i % 2 ? CREAM : color, { side: 2 }),
    );
    slice.position.set(0, 2.42, -0.3);
    model.add(slice);
  }
  for (const side of [-1, 1]) {
    const mat = cylinder(
      0.27,
      0.28,
      0.05,
      fabric(side < 0 ? CORAL : TEAL),
      side * SEAT_OFFSET,
      0.025,
      0.12,
      26,
    );
    model.add(mat);
  }
  return model;
}

export function ballPit() {
  const { radius, height } = BALL_PIT;
  const rim = torus(radius, 0.13, fabric('#8ec9cf'), 0, height - 0.06, 0);
  rim.rotation.x = HALF_PI;
  const base = torus(radius, 0.13, fabric('#f6c86a'), 0, 0.12, 0);
  base.rotation.x = HALF_PI;
  const pit = group(rim, base, cylinder(radius, radius, 0.12, matte('#5f9ea0'), 0, 0.08, 0, 36));
  const geometry = new THREE.SphereGeometry(0.085, 12, 9);
  const materials = ['#e8735f', '#f6c544', '#8ec9cf', '#c9b6e8', '#9cc47f'].map((color) => matte(color));
  const balls = [];
  for (let i = 0; i < 120; i++) {
    const reach = Math.sqrt((i + 0.5) / 120) * (radius - 0.16);
    const turn = i * 2.4;
    const ball = new THREE.Mesh(geometry, materials[i % materials.length]);
    ball.position.set(Math.cos(turn) * reach, 0.2 + (i % 3) * 0.045, Math.sin(turn) * reach);
    ball.userData.restY = ball.position.y;
    balls.push(ball);
    pit.add(ball);
  }
  pit.userData.balls = balls;
  return pit;
}

export function cushionNest() {
  const nest = group(cylinder(1.25, 1.3, 0.05, fabric('#f1ddc4'), 0, 0.025, 0, 40));
  for (const [x, z, color, turn, size] of [
    [-0.7, -0.35, '#e98f9f', 0.4, 1],
    [0.1, -0.55, '#8ec9cf', -0.2, 1.15],
    [0.75, -0.25, '#f6c86a', 0.7, 1],
    [-0.35, 0.25, '#c9b6e8', 1.1, 0.95],
    [0.45, 0.3, '#9cc47f', -0.6, 1],
  ]) {
    const cushion = roundedBox(0.72 * size, 0.17, 0.62 * size, 0.08, fabric(color), 0, 0, 0);
    cushion.rotation.y = turn;
    cushion.position.set(x, 0.12, z);
    nest.add(cushion);
  }
  return nest;
}

export function catShelves() {
  const model = group();
  for (const [i, [x, y, z]] of CAT_SHELVES.entries())
    model.add(
      roundedBox(0.85, 0.07, 0.46, 0.03, wood('#c98d58'), x, y - 0.035, z),
      roundedBox(0.74, 0.03, 0.38, 0.015, fabric([CORAL, TEAL, '#f6c86a'][i]), x, y - 0.002, z),
      roundedBox(0.05, 0.2, 0.3, 0.02, wood('#a8683b'), x, y - 0.16, z - 0.08),
    );
  return model;
}

export function jukebox() {
  const lights = ['#ff9d7a', '#ffd36b', '#8fe0d8', '#d3b0ff'].map(
    (color) => new THREE.MeshBasicMaterial({ color }),
  );
  const arches = lights.map((light, i) => torus(0.34 - i * 0.055, 0.02, light, 0, 0.98, 0.21, Math.PI));
  const record = cylinder(0.17, 0.17, 0.015, glossy('#2b2933', 0.2), 0, 0.92, 0.2, 28);
  record.rotation.x = HALF_PI;
  const model = group(
    roundedBox(0.86, 1, 0.4, 0.06, glossy('#a8433a', 0.35), 0, 0.5, 0),
    cylinder(0.43, 0.43, 0.4, glossy('#a8433a', 0.35), 0, 0.98, 0, 36),
    roundedBox(0.62, 0.34, 0.03, 0.02, matte('#f6d9a0'), 0, 0.44, 0.2),
    ...arches,
    record,
  );
  model.children[1].rotation.x = HALF_PI;
  for (let i = 0; i < 6; i++)
    model.add(roundedBox(0.07, 0.24, 0.02, 0.008, matte('#8a5a34'), -0.24 + i * 0.096, 0.44, 0.22));
  model.userData = { lights, record };
  return model;
}

/** Framed pictures of friends, more of them the more your pets have made. */
export function friendWall(friendCount) {
  const model = group();
  const frames = 8;
  for (let i = 0; i < frames; i++) {
    const isFilled = i < friendCount;
    const picture = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.3),
      matte('#fff', { map: polaroid(isFilled ? i : -1) }),
    );
    picture.position.set((i % 4) * 0.46 - 0.69, i < 4 ? 0.27 : -0.27, 0.03);
    picture.rotation.z = ((i * 5) % 7) * 0.03 - 0.09;
    model.add(
      picture,
      sphere(0.018, matte(CORAL), picture.position.x, picture.position.y + 0.15, 0.045, 1, 1, 0.6, 8),
    );
  }
  model.add(
    roundedBox(2.1, 1.16, 0.05, 0.03, wood('#c98d58')),
    roundedBox(1.98, 1.04, 0.02, 0.01, fabric('#d9b382'), 0, 0, 0.018),
  );
  return model;
}

const polaroid = (index) =>
  canvasTexture(96, 96, (context) => {
    context.fillStyle = '#fffdf6';
    context.fillRect(0, 0, 96, 96);
    context.fillStyle =
      index < 0 ? '#e6dccb' : ['#cfe3ee', '#f9d5d3', '#d3e8d2', '#f3dfb0', '#dcd3ee'][index % 5];
    context.fillRect(8, 8, 80, 66);
    if (index < 0) return;
    const fur = ['#c98a4a', '#4a4550', '#f3e3cc', '#a5673a', '#8a8f9a'][index % 5];
    context.fillStyle = fur;
    for (const side of [-1, 1]) {
      context.beginPath();
      if (index % 2) {
        context.moveTo(48 + side * 20, 46);
        context.lineTo(48 + side * 19, 18);
        context.lineTo(48 + side * 5, 32);
      } else context.ellipse(48 + side * 20, 42, 7, 15, side * 0.3, 0, 7);
      context.fill();
    }
    context.beginPath();
    context.arc(48, 46, 20, 0, 7);
    context.fill();
    context.fillStyle = index % 5 === 1 ? '#ffe9a8' : '#2b2320';
    for (const side of [-1, 1]) {
      context.beginPath();
      context.arc(48 + side * 8, 43, 3, 0, 7);
      context.fill();
    }
    context.fillStyle = '#d98f86';
    context.beginPath();
    context.ellipse(48, 51, 4, 3, 0, 0, 7);
    context.fill();
  });

export function menuBoard() {
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.86),
    matte('#fff', {
      map: canvasTexture(198, 258, (context) => {
        context.fillStyle = '#3f4a45';
        context.fillRect(0, 0, 198, 258);
        context.fillStyle = '#fff6e0';
        context.textAlign = 'center';
        context.font = '800 30px Inter, sans-serif';
        context.fillText('Today', 99, 42);
        context.font = '600 19px Inter, sans-serif';
        ['Puppuccino', 'Kitty cream', 'Pupcakes', 'Sushi', 'Noodles'].forEach((line, i) =>
          context.fillText(line, 99, 84 + i * 34),
        );
      }),
    }),
  );
  face.position.set(0, 0.52, 0.03);
  const board = group(roundedBox(0.76, 0.98, 0.04, 0.02, wood('#a8683b'), 0, 0.52, 0), face);
  board.rotation.x = -0.14;
  return group(board);
}

export function flowerBox() {
  const box = group(roundedBox(1.3, 0.34, 0.36, 0.04, wood('#a8683b'), 0, 0.17, 0));
  for (let i = 0; i < 9; i++) {
    const x = -0.54 + i * 0.135;
    const bloom = flowerModel(pick(['#f29ab0', '#fff4e0', '#f6c544', '#c9b6e8']), 0.07);
    bloom.position.set(x, 0.5 + (i % 3) * 0.05, 0.08 * (i % 2 ? 1 : -1));
    bloom.rotation.x = -0.7;
    box.add(sphere(0.11, fabric(i % 2 ? '#7fb56a' : '#5f9e57'), x, 0.38, 0, 1, 0.9, 1.1, 10), bloom);
  }
  return box;
}

/** Warm bulbs on a wire between two points. */
export function lightString(from, to, count) {
  const string = group();
  const glow = new THREE.MeshBasicMaterial({ color: '#ffe3a0' });
  const points = Array.from({ length: count }, (_, i) => {
    const along = i / (count - 1);
    const point = from.clone().lerp(to, along);
    point.y -= Math.sin(along * Math.PI) * 0.35;
    return point;
  });
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), count * 3, 0.008, 5),
    matte('#5a4a40'),
  );
  string.add(wire);
  for (const point of points) string.add(sphere(0.05, glow, point.x, point.y - 0.06, point.z, 1, 1.2, 1, 10));
  return string;
}

export const lampPost = () =>
  group(
    cylinder(0.05, 0.07, 3, matte('#4a5560'), 0, 1.5, 0, 12),
    sphere(0.16, new THREE.MeshBasicMaterial({ color: '#fff0c8' }), 0, 3.1, 0, 1, 1.1, 1, 16),
    cylinder(0.12, 0.16, 0.05, matte('#4a5560'), 0, 2.95, 0, 14),
  );

export const LIGHT_POSTS = [vec3(-9.2, 3, -3.4), vec3(-3.4, 3, 0), vec3(3.4, 3, 0), vec3(9.2, 3, -3.4)];

/** Rows of townhouses behind the café. */
export function townHouses(g) {
  const colors = ['#e9b9a0', '#cfd9c0', '#f0d9a8', '#c4d3dd', '#e3c3cc', '#d9c9b4'];
  for (let i = 0; i < 9; i++) {
    const height = 4.4 + ((i * 7) % 5) * 0.5;
    const x = -14.4 + i * 3.6;
    const house = new THREE.Group();
    house.add(roundedBox(3.4, height, 0.6, 0.04, matte(colors[i % colors.length]), 0, height / 2, 0));
    house.add(roundedBox(3.6, 0.26, 0.9, 0.05, matte('#b0644f'), 0, height + 0.08, 0.05));
    for (let floor = 1; floor < 3; floor++)
      for (const side of [-0.8, 0.8])
        house.add(
          roundedBox(0.86, 1, 0.08, 0.02, matte('#fff6e6'), side, floor * 1.6 + 1.3, 0.3),
          roundedBox(
            0.68,
            0.82,
            0.04,
            0.01,
            new THREE.MeshBasicMaterial({ color: (i + floor) % 3 ? '#9fc4d6' : '#ffe0a0' }),
            side,
            floor * 1.6 + 1.3,
            0.34,
          ),
        );
    placeAt(g, house, x, 0, -8.6 - (i % 2) * 0.4);
  }
}

export const cobbles = () =>
  canvasTexture(
    256,
    256,
    (context) => {
      context.fillStyle = '#b3a493';
      context.fillRect(0, 0, 256, 256);
      const tones = ['#d3c5b3', '#c9baa6', '#dccfbe', '#c4b5a4', '#d8c4ae'];
      for (let row = 0; row < 8; row++)
        for (let column = -1; column < 8; column++) {
          context.fillStyle = tones[(row * 3 + column * 7 + 14) % tones.length];
          context.beginPath();
          context.roundRect(column * 32 + (row % 2 ? 16 : 0) + 1.5, row * 32 + 1.5, 29, 29, 8);
          context.fill();
        }
    },
    26,
    26,
  );
