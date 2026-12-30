/**
 * More ways to decorate a room. Each list below is one shelf in the decorating panel:
 * add an entry to a list and it appears there, nothing else to change.
 */
import * as THREE from 'three';
import { color } from '../core/helpers.js';
import { HALF_PI, TAU } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { canvasTexture } from '../engine/renderer.js';
import {
  cylinder,
  extrude,
  group,
  heartShape,
  roundedBox,
  sphere,
  starShape,
  torus,
} from '../engine/shapes.js';
import { fabric } from '../engine/surface-materials.js';
import { ROOM_MOODS } from './room-customizer.js';
import { FLOORS, WALLPAPERS, WALL_COLORS, floorTexture, roomTextures, wallTexture } from './room-styles.js';
import { glossy } from '../wardrobe/party-items.js';

const WALL_SIZE = 256;
const FLOOR_SIZE = 512;

/** Repeats `draw` over a grid with every other column dropped by half a step. */
function scatter(context, columns, draw) {
  const step = WALL_SIZE / columns;
  for (let column = 0; column < columns; column++)
    for (let row = 0; row < columns; row++) {
      context.save();
      context.translate((column + 0.5) * step, ((row + (column % 2 ? 0.75 : 0.25)) * step) % WALL_SIZE);
      draw(column, row);
      context.restore();
    }
}

const ellipse = (context, x, y, width, height = width, turn = 0) => {
  context.beginPath();
  context.ellipse(x, y, width, height, turn, 0, 7);
  context.fill();
};

const heartPath = (context, size) => {
  context.beginPath();
  context.moveTo(0, size);
  context.bezierCurveTo(-size * 1.7, -size * 0.2, -size, -size * 1.4, 0, -size * 0.45);
  context.bezierCurveTo(size, -size * 1.4, size * 1.7, -size * 0.2, 0, size);
  context.fill();
};

/** `mix(amount, other)` blends the chosen wall color toward another one. */
const WALLPAPER_STYLES = {
  hearts: {
    name: 'Hearts',
    draw: (context, mix) =>
      scatter(context, 5, (column, row) => {
        context.fillStyle = (column + row) % 2 ? mix(0.6, '#ffffff') : mix(0.45, '#e8697a');
        heartPath(context, 9);
      }),
  },
  mushroom: {
    name: 'Mushrooms',
    draw: (context, mix) =>
      scatter(context, 4, (column, row) => {
        context.fillStyle = mix(0.7, '#fff6e6');
        context.fillRect(-5, 0, 10, 15);
        context.fillStyle = (column + row) % 2 ? mix(0.6, '#d9584a') : mix(0.55, '#c98a4a');
        context.beginPath();
        context.arc(0, 2, 16, Math.PI, 0);
        context.fill();
        context.fillStyle = mix(0.8, '#ffffff');
        for (const [x, y] of [
          [-8, -4],
          [1, -9],
          [8, -3],
        ])
          ellipse(context, x, y, 2.6);
      }),
  },
  fishes: {
    name: 'Little fish',
    draw: (context, mix) =>
      scatter(context, 4, (column, row) => {
        if (row % 2) context.scale(-1, 1);
        context.fillStyle = [mix(0.5, '#f0a45c'), mix(0.6, '#ffffff'), mix(0.45, '#4f97b0')][
          (column + row) % 3
        ];
        ellipse(context, 0, 0, 14, 8);
        context.beginPath();
        context.moveTo(-11, 0);
        context.lineTo(-22, -8);
        context.lineTo(-22, 8);
        context.fill();
        context.fillStyle = mix(0.6, '#2b3038');
        ellipse(context, 7, -2, 1.7);
      }),
  },
  arches: {
    name: 'Rainbow arches',
    draw: (context, mix) => {
      context.lineWidth = 7;
      for (let row = 0; row < 4; row++)
        for (let column = -1; column < 4; column++)
          [mix(0.45, '#d98f7a'), mix(0.55, '#ffffff'), mix(0.4, '#7fa59a')].forEach((shade, ring) => {
            context.strokeStyle = shade;
            context.beginPath();
            context.arc(column * 64 + (row % 2 ? 64 : 32), row * 64 + 60, 28 - ring * 9, Math.PI, 0);
            context.stroke();
          });
    },
  },
  lattice: {
    name: 'Garden lattice',
    draw: (context, mix) => {
      context.strokeStyle = mix(0.65, '#ffffff');
      context.lineWidth = 5;
      for (let line = -4; line < 9; line++) {
        for (const slope of [1, -1]) {
          context.beginPath();
          context.moveTo(line * 64, slope > 0 ? 0 : 256);
          context.lineTo(line * 64 + 256, slope > 0 ? 256 : 0);
          context.stroke();
        }
      }
      for (let x = 0; x <= 4; x++)
        for (let y = 0; y <= 4; y++) {
          context.fillStyle = (x + y) % 2 ? mix(0.5, '#e98f9f') : mix(0.45, '#7fae6a');
          ellipse(context, x * 64, y * 64, 8);
        }
    },
  },
  jungle: {
    name: 'Jungle leaves',
    draw: (context, mix) =>
      scatter(context, 4, (column, row) => {
        context.rotate((column * 2.3 + row * 1.7) % TAU);
        context.fillStyle = [mix(0.5, '#4f8a5c'), mix(0.4, '#7fb56a'), mix(0.5, '#3f7466')][
          (column + row) % 3
        ];
        for (let leaf = -3; leaf <= 3; leaf++) {
          context.save();
          context.rotate(leaf * 0.36);
          ellipse(context, 0, -20, 5, 19);
          context.restore();
        }
      }),
  },
  safari: {
    name: 'Safari spots',
    draw: (context, mix) =>
      scatter(context, 6, (column, row) => {
        context.rotate(column * 1.9 + row * 2.7);
        context.fillStyle = mix(0.42, '#a5672c');
        ellipse(context, 0, 0, 14 + ((column * row) % 4), 11);
        context.fillStyle = mix(0.18, '#a5672c');
        ellipse(context, 2, 1, 7, 5);
      }),
  },
  sprinkles: {
    name: 'Sprinkles',
    draw: (context, mix) =>
      scatter(context, 9, (column, row) => {
        context.rotate(column * 2.1 + row * 3.3);
        context.fillStyle = [
          mix(0.6, '#e8697a'),
          mix(0.6, '#f0b93c'),
          mix(0.6, '#5fa9c8'),
          mix(0.7, '#ffffff'),
        ][(column * 3 + row) % 4];
        context.beginPath();
        context.roundRect(-6, -2.2, 12, 4.4, 2.2);
        context.fill();
      }),
  },
};

function eachTile(count, draw) {
  for (let column = 0; column < count; column++) for (let row = 0; row < count; row++) draw(column, row);
}

const FLOOR_STYLES = {
  lawn: {
    name: 'Indoor lawn',
    draw(context) {
      context.fillStyle = '#8fbf6a';
      context.fillRect(0, 0, FLOOR_SIZE, FLOOR_SIZE);
      for (let i = 0; i < 9000; i++) {
        context.fillStyle = ['#7fae5c', '#a3cf7c', '#6f9f50', '#b5d98c'][i % 4];
        context.fillRect((i * 97.3) % FLOOR_SIZE, (i * 61.7) % FLOOR_SIZE, 2, 7);
      }
    },
  },
  quilt: {
    name: 'Patchwork',
    draw(context) {
      const patches = ['#f3b9a5', '#a9cfd6', '#f6dc9c', '#c9dcae', '#d5c4ea', '#f7d3dc'];
      eachTile(4, (column, row) => {
        const [x, y] = [column * 128, row * 128];
        context.fillStyle = patches[(column * 2 + row * 3) % patches.length];
        context.fillRect(x, y, 128, 128);
        context.fillStyle = '#ffffff66';
        for (let i = 0; i < 9; i++) {
          if ((column + row) % 2) ellipse(context, x + 22 + (i % 3) * 42, y + 22 + Math.floor(i / 3) * 42, 6);
          else context.fillRect(x + 8 + i * 14, y, 5, 128);
        }
        context.setLineDash([9, 7]);
        context.lineWidth = 3;
        context.strokeStyle = '#fffaf0';
        context.strokeRect(x + 6, y + 6, 116, 116);
        context.setLineDash([]);
      });
    },
  },
  pawtile: {
    name: 'Paw tiles',
    draw(context) {
      eachTile(4, (column, row) => {
        context.save();
        context.translate(column * 128 + 64, row * 128 + 64);
        context.fillStyle = (column + row) % 2 ? '#fbf3e6' : '#f0dcc8';
        context.fillRect(-64, -64, 128, 128);
        context.fillStyle = (column + row) % 2 ? '#e3a98c' : '#fffaf2';
        ellipse(context, 0, 13, 20, 16);
        for (const [x, y] of [
          [-24, -8],
          [-9, -23],
          [9, -23],
          [24, -8],
        ])
          ellipse(context, x, y, 7.5, 9);
        context.strokeStyle = '#d3bda4';
        context.lineWidth = 4;
        context.strokeRect(-64, -64, 128, 128);
        context.restore();
      });
    },
  },
  starry: {
    name: 'Night sky carpet',
    draw(context) {
      context.fillStyle = '#4a5386';
      context.fillRect(0, 0, FLOOR_SIZE, FLOOR_SIZE);
      for (let i = 0; i < 90; i++) {
        context.fillStyle = i % 5 ? '#c9d0f2' : '#ffe9a8';
        const size = i % 5 ? 2 + (i % 3) : 7;
        context.save();
        context.translate((i * 173.3) % FLOOR_SIZE, (i * 97.9) % FLOOR_SIZE);
        context.beginPath();
        for (let point = 0; point < 10; point++) {
          const reach = point % 2 ? size * 0.45 : size;
          context.lineTo(Math.sin((point * Math.PI) / 5) * reach, -Math.cos((point * Math.PI) / 5) * reach);
        }
        context.fill();
        context.restore();
      }
    },
  },
  pebble: {
    name: 'Smooth pebbles',
    draw(context) {
      context.fillStyle = '#a89a8a';
      context.fillRect(0, 0, FLOOR_SIZE, FLOOR_SIZE);
      eachTile(11, (column, row) => {
        context.fillStyle = ['#d8ccbc', '#c4b7a7', '#e3d9cb', '#b9ada0'][(column * 5 + row * 3) % 4];
        ellipse(
          context,
          (column + (row % 2 ? 0.75 : 0.25)) * 46.5,
          (row + 0.5) * 46.5,
          21 + ((column * row) % 3),
          18,
          column * 1.3 + row,
        );
      });
    },
  },
  candy: {
    name: 'Candy stripes',
    draw(context) {
      const stripes = [
        '#f7c3cf',
        '#fff3ee',
        '#fbe3b0',
        '#fff3ee',
        '#bfe0dc',
        '#fff3ee',
        '#d6c8ee',
        '#fff3ee',
      ];
      stripes.forEach((stripe, i) => {
        context.fillStyle = stripe;
        context.fillRect(0, i * 64, FLOOR_SIZE, 64);
      });
    },
  },
};

const NIGHT = { top: '#1f2a55', bottom: '#5f6aa0' };

function skyBehind(context, width, height, isNight, top, bottom) {
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, isNight ? NIGHT.top : top);
  gradient.addColorStop(1, isNight ? NIGHT.bottom : bottom);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

/** What can be seen through the windows. */
export const EXTRA_WINDOW_VIEWS = {
  wood: {
    name: 'Forest',
    draw(context, width, height, isNight) {
      skyBehind(context, width, height, isNight, '#bfe3d8', '#f1f6df');
      for (let layer = 0; layer < 3; layer++)
        for (let i = 0; i < 9; i++) {
          const x = (i * 67 + layer * 31) % (width + 40);
          const base = 250 + layer * 50;
          const size = 46 + layer * 16;
          context.fillStyle = (
            isNight ? ['#4a5f7a', '#38506a', '#273d52'] : ['#a9cfb4', '#7fb58c', '#5a9468']
          )[layer];
          for (let tier = 0; tier < 3; tier++) {
            context.beginPath();
            context.moveTo(x, base - size * (1.9 - tier * 0.45));
            context.lineTo(x - size * (0.36 + tier * 0.14), base - size * (0.9 - tier * 0.45));
            context.lineTo(x + size * (0.36 + tier * 0.14), base - size * (0.9 - tier * 0.45));
            context.fill();
          }
          context.fillRect(x - 5, base, 10, height);
        }
    },
  },
  sunset: {
    name: 'Sunset',
    draw(context, width, height, isNight) {
      skyBehind(context, width, height, isNight, '#f49a86', '#fde3a8');
      context.fillStyle = isNight ? '#fff3cf' : '#fff0c0';
      ellipse(context, 260, 210, 46);
      for (const [y, shade, night] of [
        [230, '#d98a92', '#46508a'],
        [268, '#b9708c', '#394274'],
        [312, '#8f5a82', '#2a3160'],
      ]) {
        context.fillStyle = isNight ? night : shade;
        context.beginPath();
        context.moveTo(0, height);
        for (let x = 0; x <= width; x += 8) context.lineTo(x, y + Math.sin(x / 70 + y) * 20);
        context.lineTo(width, height);
        context.fill();
      }
    },
  },
  snowy: {
    name: 'Snowy village',
    draw(context, width, height, isNight) {
      skyBehind(context, width, height, isNight, '#a9c9e6', '#eef5fb');
      context.fillStyle = isNight ? '#a9b8dc' : '#ffffff';
      ellipse(context, 120, 400, 260, 130);
      ellipse(context, 420, 410, 260, 150);
      for (let i = 0; i < 5; i++) {
        const [x, y] = [50 + i * 104, 262 + (i % 2) * 24];
        context.fillStyle = ['#d98f7a', '#e8c48a', '#9cb8c9', '#c98a94', '#b5c49a'][i];
        context.fillRect(x - 26, y, 52, 44);
        context.fillStyle = '#ffffff';
        context.beginPath();
        context.moveTo(x - 35, y + 3);
        context.lineTo(x, y - 32);
        context.lineTo(x + 35, y + 3);
        context.fill();
        context.fillStyle = '#ffe08a';
        context.fillRect(x - 14, y + 13, 11, 12);
        context.fillRect(x + 5, y + 13, 11, 12);
      }
      context.fillStyle = '#ffffff';
      for (let i = 0; i < 70; i++) ellipse(context, (i * 83) % width, (i * 47) % height, 1.6 + (i % 3));
    },
  },
  reef: {
    name: 'Under the sea',
    draw(context, width, height, isNight) {
      skyBehind(context, width, height, isNight, '#5fc3d6', '#2f7fa8');
      context.fillStyle = '#f0dcae';
      ellipse(context, 256, 400, 330, 60);
      for (let i = 0; i < 9; i++) {
        const x = 24 + i * 58;
        context.strokeStyle = ['#f08f9f', '#f6b45c', '#7fc79a'][i % 3];
        context.lineWidth = 9;
        context.lineCap = 'round';
        for (const lean of [-18, 0, 18]) {
          context.beginPath();
          context.moveTo(x, 360);
          context.quadraticCurveTo(x + lean, 320, x + lean * 1.4, 290 - (i % 3) * 12);
          context.stroke();
        }
      }
      for (let i = 0; i < 8; i++) {
        const [x, y] = [((i * 127) % 470) + 20, 60 + ((i * 71) % 190)];
        context.fillStyle = ['#f6c544', '#f58f6e', '#fff3e0', '#c9b6e8'][i % 4];
        ellipse(context, x, y, 19, 11);
        context.beginPath();
        context.moveTo(x - 15, y);
        context.lineTo(x - 30, y - 11);
        context.lineTo(x - 30, y + 11);
        context.fill();
        context.fillStyle = '#23303a';
        ellipse(context, x + 10, y - 2, 2.4);
      }
    },
  },
};

const onSky = (sky, draw) => (context) => {
  context.fillStyle = sky;
  context.fillRect(0, 0, 256, 256);
  draw(context);
};

export const EXTRA_WALL_ART = {
  sunny: {
    name: 'Sunshine',
    draw: onSky('#fbe3b0', (context) => {
      context.fillStyle = '#f29a4a';
      for (let ray = 0; ray < 12; ray++) {
        context.save();
        context.translate(128, 128);
        context.rotate((ray / 12) * TAU);
        context.fillRect(-7, -108, 14, 38);
        context.restore();
      }
      context.fillStyle = '#f6c544';
      ellipse(context, 128, 128, 56);
    }),
  },
  balloon: {
    name: 'Hot air balloon',
    draw: onSky('#bfe0ee', (context) => {
      context.fillStyle = '#ffffff';
      ellipse(context, 60, 190, 44, 17);
      ellipse(context, 205, 80, 36, 14);
      ['#e8735f', '#fff3da', '#5fa9c8', '#fff3da', '#e8735f'].forEach((stripe, i) => {
        context.fillStyle = stripe;
        ellipse(context, 128, 98, 62 - i * 14, 66);
      });
      context.fillStyle = '#a5673a';
      context.fillRect(110, 184, 36, 26);
      context.fillRect(112, 158, 3, 28);
      context.fillRect(141, 158, 3, 28);
    }),
  },
  bone: {
    name: 'Bone',
    draw: onSky('#a9d0c4', (context) => {
      context.translate(128, 128);
      context.rotate(-0.5);
      context.fillStyle = '#fffaf2';
      context.fillRect(-58, -17, 116, 34);
      for (const x of [-62, 62]) for (const y of [-19, 19]) ellipse(context, x, y, 24);
    }),
  },
  giraffe: {
    name: 'Giraffe',
    draw: onSky('#f6dfc4', (context) => {
      context.fillStyle = '#f0c46a';
      context.fillRect(104, 104, 44, 152);
      ellipse(context, 130, 92, 38, 44);
      ellipse(context, 130, 122, 27, 24);
      for (const side of [-1, 1]) {
        context.fillRect(130 + side * 17 - 4, 32, 8, 28);
        ellipse(context, 130 + side * 50, 72, 20, 10, side * -0.4);
      }
      context.fillStyle = '#a5672c';
      for (const [x, y, size] of [
        [116, 170, 11],
        [138, 190, 13],
        [114, 212, 12],
        [138, 234, 11],
        [113, 32, 7],
        [147, 32, 7],
      ])
        ellipse(context, x, y, size);
      context.fillStyle = '#2b2320';
      for (const side of [-1, 1]) {
        ellipse(context, 130 + side * 18, 88, 5.5, 7);
        ellipse(context, 130 + side * 9, 124, 3);
      }
    }),
  },
  cupcake: {
    name: 'Cupcake',
    draw: onSky('#fbdcd5', (context) => {
      context.fillStyle = '#e0a95a';
      context.beginPath();
      context.moveTo(74, 142);
      context.lineTo(182, 142);
      context.lineTo(164, 212);
      context.lineTo(92, 212);
      context.fill();
      context.fillStyle = '#fffaf2';
      ellipse(context, 128, 134, 66, 26);
      ellipse(context, 128, 108, 48, 24);
      ellipse(context, 128, 84, 28, 20);
      context.fillStyle = '#e0564c';
      ellipse(context, 128, 62, 12);
    }),
  },
  yarn: {
    name: 'Ball of yarn',
    draw: onSky('#cfd9ee', (context) => {
      context.fillStyle = '#e98f9f';
      ellipse(context, 122, 128, 66);
      context.strokeStyle = '#c96a80';
      context.lineWidth = 6;
      for (let i = 0; i < 4; i++) {
        context.beginPath();
        context.ellipse(122, 128, 62 - i * 14, 62, 0.8, 0, 7);
        context.stroke();
      }
      context.beginPath();
      context.moveTo(172, 172);
      context.quadraticCurveTo(214, 226, 252, 190);
      context.stroke();
    }),
  },
};

const lit = (tint) => new THREE.MeshBasicMaterial({ color: tint });

/** Strung along the top of the wall. `build(i)` makes the i-th piece, or nothing. */
export const EXTRA_GARLANDS = {
  lantern: {
    name: 'Paper lanterns',
    build: (i) =>
      i % 2
        ? null
        : group(
            sphere(
              0.13,
              lit(['#ffc9a0', '#ffe3a0', '#f7b9c4', '#bfe6e0'][(i / 2) % 4]),
              0,
              -0.14,
              0,
              1,
              0.92,
              1,
              16,
            ),
            cylinder(0.05, 0.05, 0.02, matte('#7a5a44'), 0, -0.02, 0, 12),
            cylinder(0.05, 0.05, 0.02, matte('#7a5a44'), 0, -0.26, 0, 12),
          ),
  },
  heart: {
    name: 'Little hearts',
    build(i) {
      const heart = extrude(heartShape(0.09), 0.02, matte(['#e8697a', '#f7b9c4', '#fff3ee'][i % 3]));
      heart.position.y = -0.1;
      return group(heart);
    },
  },
  cloud: {
    name: 'Clouds and drops',
    build(i) {
      if (i % 3 === 0)
        return group(
          ...[
            [-0.09, 0, 0.075],
            [0, 0.035, 0.095],
            [0.1, 0, 0.075],
          ].map(([x, y, size]) => sphere(size, fabric('#ffffff'), x, y - 0.06, 0, 1, 0.85, 0.5, 14)),
        );
      return group(sphere(0.032, matte('#8ec9e6'), 0, -0.08 - (i % 3) * 0.05, 0, 1, 1.5, 0.6, 10));
    },
  },
  snack: {
    name: 'Bones and fish',
    build(i) {
      const paint = matte(['#fff3e0', '#f0a45c', '#8ec9cf', '#e98f9f'][i % 4]);
      if (i % 2)
        return group(
          sphere(0.075, paint, 0, -0.08, 0, 1.4, 0.8, 0.4, 14),
          sphere(0.05, paint, -0.12, -0.08, 0, 0.8, 1.2, 0.3, 8),
        );
      return group(
        roundedBox(0.18, 0.05, 0.03, 0.012, paint, 0, -0.08, 0),
        ...[-0.09, 0.09].flatMap((x) =>
          [-0.105, -0.055].map((y) => sphere(0.036, paint, x, y, 0, 1, 1, 0.5, 10)),
        ),
      );
    },
  },
};

/** Hung from the ceiling, in front of the back wall. `x` runs from -1 to 1 across the room. */
export const HANGING_STYLES = {
  planes: {
    name: 'Paper planes',
    build: () =>
      spread(6, (i) => {
        const plane = new THREE.Mesh(
          paperPlane(),
          matte(['#fffaf0', '#f7c9a8', '#bfe0ee'][i % 3], { side: 2 }),
        );
        plane.rotation.set(0.2, i * 1.3 + 0.6, 0.3);
        return group(plane);
      }),
  },
  stars: {
    name: 'Star mobile',
    build: () =>
      spread(8, (i) => {
        const star = extrude(starShape(i % 3 ? 0.13 : 0.19), 0.03, lit(i % 2 ? '#ffe9a8' : '#fff8e6'));
        star.rotation.y = i * 0.7;
        return group(star);
      }),
  },
  planets: {
    name: 'Planets',
    build: () =>
      spread(6, (i) => {
        const size = [0.16, 0.26, 0.2, 0.3, 0.17, 0.22][i];
        const planet = group(
          sphere(size, glossy(['#e98f6a', '#f3cf8a', '#5fa9c8', '#d9a26a', '#c9b6e8', '#8fc7a8'][i], 0.6)),
        );
        if (i === 3) {
          const ring = torus(size * 1.6, 0.03, matte('#fff0cf'));
          ring.rotation.x = HALF_PI - 0.35;
          planet.add(ring);
        }
        return planet;
      }),
  },
  baskets: {
    name: 'Hanging plants',
    build: () =>
      spread(5, (i) => {
        const basket = group(sphere(0.2, fabric('#c9964e'), 0, 0, 0, 1, 0.7, 1, 16));
        for (let vine = 0; vine < 9; vine++) {
          const turn = vine * 0.7;
          for (let leaf = 0; leaf < 4; leaf++)
            basket.add(
              sphere(
                0.065,
                fabric(['#5f9e57', '#7fb56a', '#4f8a4c'][(vine + leaf + i) % 3]),
                Math.cos(turn) * (0.17 + leaf * 0.02),
                0.12 - leaf * 0.13,
                Math.sin(turn) * (0.17 + leaf * 0.02),
                1,
                1.3,
                0.6,
                8,
              ),
            );
        }
        return basket;
      }),
  },
  chandelier: {
    name: 'Chandelier',
    build() {
      const gold = glossy('#e3b448', 0.25);
      const chandelier = group(sphere(0.12, gold), torus(0.52, 0.025, gold));
      chandelier.children[1].rotation.x = HALF_PI;
      for (let arm = 0; arm < 8; arm++) {
        const turn = (arm / 8) * TAU;
        const [x, z] = [Math.cos(turn) * 0.52, Math.sin(turn) * 0.52];
        chandelier.add(
          cylinder(0.02, 0.025, 0.13, matte('#fffaf0'), x, 0.08, z, 10),
          sphere(0.03, lit('#ffe3a0'), x, 0.18, z, 1, 1.7, 1, 10),
          sphere(0.032, glossy('#d9f0f5', 0.05), x, -0.09, z, 1, 1.6, 1, 8),
        );
        const spoke = cylinder(0.014, 0.014, 0.52, gold, x / 2, 0, z / 2, 6);
        spoke.rotation.set(0, -turn, HALF_PI, 'YXZ');
        chandelier.add(spoke);
      }
      return [{ x: 0, drop: 1.05, model: chandelier }];
    },
  },
  pompoms: {
    name: 'Pom-poms',
    build: () =>
      spread(9, (i) =>
        group(
          sphere(
            0.13 + (i % 3) * 0.05,
            fabric(['#f7b9c4', '#fff3e0', '#a9dcd8', '#f6d58a', '#cdbcee'][i % 5]),
            0,
            0,
            0,
            1,
            0.92,
            1,
            16,
          ),
        ),
      ),
  },
};

/** Spaces pieces across the ceiling, some lower than others. */
const spread = (count, build) =>
  Array.from({ length: count }, (_, i) => ({
    x: count === 1 ? 0 : -0.82 + (i / (count - 1)) * 1.64,
    drop: 0.55 + ((i * 5) % 4) * 0.16,
    model: build(i),
  }));

function paperPlane() {
  const geometry = new THREE.BufferGeometry();
  const nose = [0, 0, 0.26];
  const tail = [0, 0.02, -0.18];
  const keel = [0, -0.09, -0.18];
  const points = [
    [nose, [-0.19, 0.03, -0.18], tail],
    [nose, tail, [0.19, 0.03, -0.18]],
    [nose, tail, keel],
  ].flat(2);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Name, sky and ground light with strength, then lamp light with strength. */
const MOODS = {
  sunset: ['Golden sunset', '#ffe6cc', '#cf9a84', 1.5, '#ffc897', 1.9],
  ocean: ['Under the sea', '#e2f5f9', '#8fb3c4', 1.6, '#dcf5f8', 1.7],
  candle: ['Candlelight', '#fbdcb8', '#94685a', 1.15, '#ffcd8c', 1.4],
  berry: ['Berry', '#f8eaff', '#c3a3c9', 1.55, '#ffe2f2', 1.7],
};

const MORE_WALL_COLORS = ['#f6b7a3', '#b9d6a3', '#a5b6dd', '#f2df9a', '#6d8b74', '#8a5f7f'];

/** Fine speckles, so flat color looks like a real surface. */
function addGrain(context, size) {
  for (let i = 0; i < size * 5; i++) {
    context.fillStyle = i % 2 ? '#ffffff10' : '#3a1c080c';
    context.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
}

export function setup() {
  for (const [key, { name }] of Object.entries(WALLPAPER_STYLES)) WALLPAPERS.push([key, name]);
  for (const [key, { name }] of Object.entries(FLOOR_STYLES)) FLOORS.push([key, name]);
  WALL_COLORS.push(...MORE_WALL_COLORS);
  Object.assign(ROOM_MOODS, MOODS);
  wallTexture.extend(
    (base) =>
      function (key, wallColor) {
        const style = WALLPAPER_STYLES[key];
        if (!style) return base(key, wallColor);
        return (roomTextures[`w${key}${wallColor}`] ??= canvasTexture(WALL_SIZE, WALL_SIZE, (context) => {
          const mix = (amount, other) => '#' + color(wallColor).lerp(color(other), amount).getHexString();
          context.fillStyle = wallColor;
          context.fillRect(0, 0, WALL_SIZE, WALL_SIZE);
          style.draw(context, mix);
          addGrain(context, WALL_SIZE);
        }));
      },
  );
  floorTexture.extend(
    (base) =>
      function (key) {
        const style = FLOOR_STYLES[key];
        if (!style) return base(key);
        return (roomTextures[`f${key}`] ??= canvasTexture(FLOOR_SIZE, FLOOR_SIZE, (context) => {
          style.draw(context);
          addGrain(context, FLOOR_SIZE);
        }));
      },
  );
}
