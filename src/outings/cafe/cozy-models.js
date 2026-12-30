/** What makes the café cozy: the fireplace, the story corner, ivy, lanterns and a wooden floor. */
import * as THREE from 'three';
import { CAFE } from '../../config/cafe.js';
import { HALF_PI, TAU } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { canvasTexture } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { flames } from '../../house/furniture/shapes-for-furniture.js';
import { flowerModel } from '../../wardrobe/base-items.js';

/** Where things stand, used by both the scenery and the activities. */
export const FIREPLACE = { x: 6.2, z: -4.1, emberY: 0.36 };
export const STORY_CORNER = { x: -5.7, z: 0.75, radius: 1.3 };
export const BOOKCASE = { x: -6.2, z: -3.95 };
/** Where Toffee sits, on a step behind the counter. */
export const BARISTA_SPOT = { x: 0.1, y: 0.6, z: -4.06 };

/** Warm planks under the whole terrace. */
export function woodenDeck() {
  const width = CAFE.halfWidth * 2 + 0.5;
  const depth = 7.7;
  const planks = canvasTexture(
    512,
    512,
    (context) => {
      const tones = ['#c98f5c', '#bd8452', '#d29a66', '#c48a57', '#b97f4e', '#cf9562'];
      for (let row = 0; row < 8; row++) {
        context.fillStyle = tones[(row * 5 + 2) % tones.length];
        context.fillRect(0, row * 64, 512, 64);
        const joint = (row * 197) % 512;
        context.fillStyle = tones[(row * 3 + 1) % tones.length];
        context.fillRect(joint, row * 64, 512 - joint, 64);
        context.strokeStyle = '#8a572f30';
        context.lineWidth = 2;
        for (let line = 0; line < 4; line++) {
          const y = row * 64 + 12 + line * 13;
          context.beginPath();
          context.moveTo(0, y);
          context.bezierCurveTo(170, y + 5 * Math.sin(row + line), 340, y - 5, 512, y);
          context.stroke();
        }
        context.fillStyle = '#7a4a2a';
        context.fillRect(0, row * 64, 512, 3);
        context.fillRect(joint, row * 64, 3, 64);
      }
    },
    5,
    2.4,
  );
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), matte('#fff', { map: planks }));
  deck.rotation.x = -HALF_PI;
  deck.position.set(0, 0.008, -0.65);
  deck.receiveShadow = true;
  return deck;
}

/** A round woven rug, in rings. */
export function roundRug(radius, colors) {
  const rug = group();
  colors.forEach((color, i) => {
    const ring = radius * (1 - i / colors.length);
    rug.add(cylinder(ring, ring, 0.016 + i * 0.002, fabric(color), 0, 0.012 + i * 0.001, 0, 48));
  });
  return rug;
}

/** A soft pool of firelight. Its strength is animated. */
export function firelight(width, height) {
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(128, 128, (context) => {
        const light = context.createRadialGradient(64, 64, 4, 64, 64, 64);
        light.addColorStop(0, '#ffb75ccc');
        light.addColorStop(0.5, '#ff9a4a55');
        light.addColorStop(1, '#ff8a3a00');
        context.fillStyle = light;
        context.fillRect(0, 0, 128, 128);
      }),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glow.renderOrder = 3;
  return glow;
}

export function fireplace() {
  const stones = ['#b9a692', '#a99682', '#c7b6a2', '#b09c88'];
  const model = group(
    roundedBox(2.1, 2.5, 0.5, 0.05, matte('#a8937e'), 0, 1.25, 0),
    roundedBox(1.5, 1.6, 0.42, 0.05, matte('#b09c88'), 0, 3.1, -0.02),
    roundedBox(2.5, 0.12, 0.78, 0.04, wood('#8a5a34'), 0, 1.52, 0.08),
    roundedBox(2.3, 0.1, 1, 0.04, matte('#97836f'), 0, 0.05, 0.2),
    roundedBox(1.16, 0.92, 0.04, 0.02, matte('#2e221d'), 0, 0.58, 0.25),
  );
  // big round-cornered stones around the opening, laid by hand
  for (let row = 0; row < 7; row++)
    for (let column = 0; column < 6; column++) {
      const x = -0.86 + column * 0.345 + (row % 2 ? 0.06 : -0.04);
      const y = 0.22 + row * 0.33;
      if ((Math.abs(x) < 0.7 && y < 1.12) || Math.abs(y - 1.52) < 0.12) continue;
      model.add(roundedBox(0.31, 0.27, 0.09, 0.045, matte(stones[(row * 3 + column * 5) % 4]), x, y, 0.25));
    }
  // logs, embers and flames
  for (const [x, turn, y] of [
    [-0.16, 0.35, 0.2],
    [0.16, -0.3, 0.2],
    [0, 0.05, 0.3],
  ]) {
    const log = cylinder(0.075, 0.075, 0.62, wood('#6b4128'), x, y, 0.36, 12);
    log.rotation.set(0, turn, HALF_PI);
    model.add(log);
  }
  const fire = flames(0.13, 0.5);
  fire.position.z = 0.36;
  fire.scale.setScalar(1.15);
  const glow = firelight(1.7, 1.5);
  glow.position.set(0, 0.62, 0.42);
  const floorGlow = firelight(4.4, 3.4);
  floorGlow.rotation.x = -HALF_PI;
  floorGlow.position.set(0, 0.066, 1.5);
  model.add(fire, glow, floorGlow);
  // on the mantelpiece: candles, a clock, a plant and a garland
  const candle = (x, height) =>
    group(
      cylinder(0.05, 0.055, height, matte('#fff3dc'), x, 1.58 + height / 2, 0.36, 14),
      sphere(
        0.026,
        new THREE.MeshBasicMaterial({ color: '#ffd36b' }),
        x,
        1.62 + height,
        0.36,
        0.8,
        1.6,
        0.8,
        8,
      ),
    );
  const clock = cylinder(0.17, 0.17, 0.09, wood('#c98d58'), 0, 1.78, 0.34, 28);
  clock.rotation.x = HALF_PI;
  model.add(candle(-0.95, 0.22), candle(-0.8, 0.14), candle(0.98, 0.18));
  model.add(
    clock,
    cylinder(0.09, 0.07, 0.14, matte('#e8735f'), 0.68, 1.65, 0.36, 16),
    sphere(0.14, fabric('#6fa860'), 0.68, 1.82, 0.36, 1, 1, 1, 12),
  );
  const face = cylinder(0.14, 0.14, 0.1, matte('#fffaf0'), 0, 1.78, 0.345, 28);
  face.rotation.x = HALF_PI;
  model.add(
    face,
    roundedBox(0.012, 0.09, 0.012, 0.004, matte('#4a2f1c'), 0, 1.81, 0.4),
    roundedBox(0.07, 0.012, 0.012, 0.004, matte('#4a2f1c'), 0.03, 1.78, 0.4),
  );
  for (let i = 0; i < 9; i++) {
    const along = i / 8 - 0.5;
    model.add(
      sphere(
        0.05,
        fabric(['#e8735f', '#f6c86a', '#8ec9cf'][i % 3]),
        along * 2.2,
        1.42 - Math.cos(along * Math.PI) * 0.12,
        0.48,
        1,
        1,
        1,
        10,
      ),
    );
  }
  model.userData = { fire, glows: [glow.material, floorGlow.material] };
  return model;
}

/** Split logs in a basket, with a folded blanket over the edge. */
export function logBasket() {
  const basket = group(cylinder(0.32, 0.26, 0.3, fabric('#c79a62'), 0, 0.16, 0, 20));
  for (let i = 0; i < 5; i++) {
    const log = cylinder(0.065, 0.065, 0.5, wood(i % 2 ? '#8a5a34' : '#a06a3e'), 0, 0, 0, 10);
    log.position.set(Math.cos(i * 1.3) * 0.13, 0.36, Math.sin(i * 1.3) * 0.13);
    log.rotation.set(0.25 * Math.cos(i), 0, 0.3 * Math.sin(i * 2));
    basket.add(log);
  }
  basket.add(roundedBox(0.3, 0.05, 0.4, 0.02, fabric('#e98f9f'), 0.02, 0.33, 0.24));
  return basket;
}

export function bookcase() {
  const frame = wood('#a8683b');
  const model = group(
    roundedBox(2, 0.06, 0.42, 0.02, frame, 0, 1.16, 0),
    roundedBox(2, 0.06, 0.42, 0.02, frame, 0, 0.6, 0),
    roundedBox(2, 0.08, 0.42, 0.02, frame, 0, 0.05, 0),
    roundedBox(1.96, 1.14, 0.04, 0.01, wood('#c08a5a'), 0, 0.6, -0.18),
  );
  for (const x of [-0.98, 0, 0.98]) model.add(roundedBox(0.06, 1.16, 0.42, 0.02, frame, x, 0.6, 0));
  const spines = ['#e8735f', '#5f9ea0', '#f6c544', '#c9b6e8', '#8a5a7a', '#7fb56a', '#fff1dc'];
  for (let shelf = 0; shelf < 2; shelf++) {
    let x = -0.9;
    for (let i = 0; x < 0.88; i++) {
      const thickness = 0.05 + ((i * 7 + shelf) % 4) * 0.016;
      const height = 0.32 + ((i * 5 + shelf * 3) % 5) * 0.03;
      x += thickness + 0.008;
      if (Math.abs(x) < 0.08 || (i * 3 + shelf) % 11 === 0) continue;
      const book = roundedBox(
        thickness,
        height,
        0.27,
        0.01,
        matte(spines[(i + shelf * 2) % 7]),
        x,
        0.09 + shelf * 0.54 + height / 2,
        0.02,
      );
      book.rotation.z = i % 9 === 4 ? 0.12 : 0;
      model.add(book);
    }
  }
  // a fern and a lamp on top
  model.add(
    cylinder(0.1, 0.08, 0.14, matte('#e8735f'), -0.7, 1.26, 0, 16),
    cylinder(0.03, 0.05, 0.24, wood('#c98d58'), 0.68, 1.3, 0, 12),
    cylinder(0.11, 0.18, 0.2, new THREE.MeshBasicMaterial({ color: '#ffe2a6' }), 0.68, 1.5, 0, 20),
  );
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * TAU;
    const leaf = sphere(0.05, fabric(i % 2 ? '#6fa860' : '#83bd72'), 0, 0.13, 0, 0.5, 2.6, 0.3, 8);
    const stalk = group(leaf);
    stalk.position.set(-0.7, 1.32, 0);
    stalk.rotation.set(Math.cos(turn) * 0.8, 0, Math.sin(turn) * 0.8);
    model.add(stalk);
  }
  return model;
}

const HILL = { night: '#3d4a7a', day: '#8fbf7a' };

/** The pictures in the story books, each drawn on a 256 by 200 page. */
const SCENES = {
  moon(draw) {
    draw.sky('#2f3a6b', HILL.night);
    draw.circle(128, 70, 34, '#ffeeb0');
    draw.circle(118, 62, 6, '#f3dc94');
    draw.oval(128, 164, 62, 20, '#fffaf2');
    draw.oval(128, 160, 40, 10, '#ffeeb0');
  },
  stars(draw) {
    draw.sky('#2c3566', HILL.night);
    for (let i = 0; i < 16; i++) draw.circle((i * 67) % 250, (i * 41) % 110, 2 + (i % 3), '#ffeeb0');
    draw.circle(196, 44, 18, '#ffeeb0');
  },
  boat(draw) {
    draw.sky('#bfe3f0', '#5fa9c8');
    draw.shape([84, 132, 172, 132, 154, 160, 102, 160], '#b5653a');
    draw.shape([126, 126, 126, 50, 176, 116], '#fff6e6');
    draw.shape([120, 126, 120, 66, 86, 118], '#e8735f');
  },
  island(draw) {
    draw.sky('#fbd9b0', '#5fa9c8');
    draw.oval(128, 156, 82, 22, '#f0d9a4');
    draw.shape([122, 150, 132, 150, 138, 78, 130, 78], '#8a5a34');
    for (const side of [-1, 0, 1]) draw.oval(134 + side * 24, 74 + Math.abs(side) * 10, 26, 9, '#6fa860');
  },
  cake(draw) {
    draw.sky('#fbe3d6', '#e9c7a4');
    draw.shape([84, 110, 172, 110, 172, 154, 84, 154], '#d9a066');
    draw.oval(128, 110, 48, 15, '#f7a8bb');
    draw.shape([124, 98, 132, 98, 132, 70, 124, 70], '#8ec9cf');
    draw.oval(128, 62, 5, 9, '#ffb13b');
    for (const side of [-1, 1]) draw.oval(128 + side * 22, 164, 13, 6, '#8a5a34');
  },
  party(draw) {
    draw.sky('#fff0cf', '#e9c7a4');
    ['#e8735f', '#f6c544', '#8ec9cf', '#c9b6e8', '#7fb56a'].forEach((color, i) => {
      draw.shape([20 + i * 48, 22, 56 + i * 48, 22, 38 + i * 48, 54], color);
      draw.circle(36 + i * 46, 118 - (i % 2) * 18, 17, color);
    });
  },
  dragon(draw) {
    draw.sky('#d9ead2', '#8fbf7a');
    draw.shape([92, 120, 164, 120, 152, 164, 104, 164], '#fffaf2');
    draw.circle(128, 96, 26, '#6fae7c');
    draw.shape([110, 78, 118, 54, 124, 76], '#f6c544');
    draw.shape([132, 76, 138, 54, 146, 78], '#f6c544');
    draw.circle(119, 94, 4, '#2b2320');
    draw.circle(137, 94, 4, '#2b2320');
  },
  snow(draw) {
    draw.sky('#cfdff0', '#f4f7fb');
    for (let i = 0; i < 22; i++) draw.circle((i * 59) % 254, (i * 37) % 150, 4, '#ffffff');
    draw.shape([98, 120, 158, 120, 158, 162, 98, 162], '#c98a5a');
    draw.shape([88, 122, 128, 84, 168, 122], '#f7fbff');
  },
  village(draw) {
    draw.sky('#f3c9a6', '#f4f7fb');
    ['#e8735f', '#f0d9a8', '#8ec9cf'].forEach((color, i) => {
      const x = 44 + i * 62;
      draw.shape([x, 112, x + 44, 112, x + 44, 156, x, 156], color);
      draw.shape([x - 6, 114, x + 22, 84, x + 50, 114], '#fdfdff');
      draw.shape([x + 15, 124, x + 29, 124, x + 29, 140, x + 15, 140], '#ffe0a0');
    });
  },
};

function drawScene(context, key) {
  const fill = (color) => {
    context.fillStyle = color;
    context.fill();
  };
  SCENES[key]({
    sky(color, ground) {
      context.fillStyle = color;
      context.fillRect(0, 0, 256, 200);
      context.beginPath();
      context.ellipse(128, 214, 190, 74, 0, 0, TAU);
      fill(ground);
    },
    circle(x, y, radius, color) {
      context.beginPath();
      context.arc(x, y, radius, 0, TAU);
      fill(color);
    },
    oval(x, y, across, down, color) {
      context.beginPath();
      context.ellipse(x, y, across, down, 0, 0, TAU);
      fill(color);
    },
    shape(points, color) {
      context.beginPath();
      for (let i = 0; i < points.length; i += 2) context.lineTo(points[i], points[i + 1]);
      fill(color);
    },
  });
}

/** A big book on a stand. `turnTo(scene)` shows another picture. */
export function storyBook(cover) {
  const width = 1.2;
  const height = 0.62;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 264;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const pages = new THREE.Mesh(new THREE.PlaneGeometry(width, height), matte('#fff', { map }));
  pages.position.set(0, 0, 0.035);
  const book = group(
    roundedBox(width + 0.08, height + 0.08, 0.04, 0.02, matte(cover)),
    roundedBox(width, height, 0.02, 0.01, matte('#fffaf0'), 0, 0, 0.022),
    pages,
  );
  book.position.y = 0.62;
  book.rotation.x = -0.24;
  const legs = [-0.34, 0.34].map((x) => {
    const leg = cylinder(0.022, 0.028, 0.7, wood('#a8683b'), x, 0.3, -0.12, 10);
    leg.rotation.x = -0.24;
    return leg;
  });
  const model = group(book, roundedBox(1, 0.04, 0.12, 0.015, wood('#a8683b'), 0, 0.28, 0.02), ...legs);
  model.userData.turnTo = (scene) => {
    const context = canvas.getContext('2d');
    context.fillStyle = '#fffaf0';
    context.fillRect(0, 0, 512, 264);
    context.save();
    context.translate(16, 32);
    context.scale(0.88, 1);
    drawScene(context, scene);
    context.restore();
    context.fillStyle = '#c9b9a4';
    for (let line = 0; line < 7; line++) context.fillRect(276, 48 + line * 27, line % 3 === 2 ? 120 : 210, 7);
    context.fillStyle = '#4a2f1c22';
    context.fillRect(252, 0, 8, 264);
    map.needsUpdate = true;
  };
  return model;
}

const fraction = (value) => value - Math.floor(value);

/** Ivy and little flowers climbing the wall. */
export function ivy(width, height, seed = 0) {
  const vine = group();
  const greens = ['#5f9455', '#71a963', '#86ba74'].map((color) => fabric(color));
  const count = Math.round(width * height * 34);
  for (let i = 0; i < count; i++) {
    const across = fraction(i * 0.618 + seed) - 0.5;
    const drop = fraction(i * 0.377 + seed * 2) ** 1.5;
    const reach = height * (0.55 + 0.45 * Math.sin(across * 9 + seed * 5) ** 2);
    vine.add(
      sphere(
        0.085 + (i % 3) * 0.018,
        greens[i % 3],
        across * width,
        -drop * reach,
        0.05 + (i % 4) * 0.012,
        1,
        1,
        0.45,
        7,
      ),
    );
    if (i % 9 === 0) {
      const bloom = flowerModel(['#fff4e0', '#f29ab0'][i % 2], 0.045);
      bloom.position.set(across * width, -drop * reach, 0.14);
      vine.add(bloom);
    }
  }
  return vine;
}

/** A lantern with a candle in it, to stand on the floor or hang from a hook. */
export function candleLantern(size = 1) {
  const metal = matte('#4a4038');
  const lantern = group(
    roundedBox(0.24, 0.03, 0.24, 0.01, metal, 0, 0.015, 0),
    roundedBox(0.26, 0.04, 0.26, 0.01, metal, 0, 0.4, 0),
    cylinder(0.05, 0.13, 0.09, metal, 0, 0.46, 0, 4),
    cylinder(0.055, 0.055, 0.15, matte('#fff3dc'), 0, 0.1, 0, 12),
    sphere(0.03, new THREE.MeshBasicMaterial({ color: '#ffcf62' }), 0, 0.215, 0, 0.8, 1.7, 0.8, 8),
    torus(0.05, 0.01, metal, 0, 0.55, 0),
  );
  for (const x of [-0.105, 0.105])
    for (const z of [-0.105, 0.105]) lantern.add(roundedBox(0.018, 0.38, 0.018, 0.004, metal, x, 0.2, z));
  lantern.scale.setScalar(size);
  return lantern;
}

/** Cloth flags on a string, from `from` to `to`. */
export function bunting(from, to, count) {
  const string = group();
  const cloths = ['#e8735f', '#fff1dc', '#8ec9cf', '#f6c86a'].map((color) => matte(color, { side: 2 }));
  const flag = new THREE.BufferGeometry();
  flag.setAttribute('position', new THREE.Float32BufferAttribute([-0.12, 0, 0, 0, -0.24, 0, 0.12, 0, 0], 3));
  flag.computeVertexNormals();
  for (let i = 0; i < count; i++) {
    const along = (i + 0.5) / count;
    const cloth = new THREE.Mesh(flag, cloths[i % cloths.length]);
    cloth.position.copy(from).lerp(to, along);
    cloth.position.y -= Math.sin(along * Math.PI) * 0.22;
    string.add(cloth);
  }
  return string;
}

/** A biscuit on a long fork, resting on a little stand. */
export function toastingFork(length) {
  const biscuit = cylinder(0.12, 0.12, 0.045, matte('#f3dcae'), 0, 0, 0, 24);
  biscuit.rotation.x = HALF_PI;
  biscuit.position.x = length;
  const fork = group(biscuit);
  const handle = cylinder(0.014, 0.014, length, matte('#6a5a50'), length / 2, 0, 0, 8);
  handle.rotation.z = HALF_PI;
  const grip = cylinder(0.028, 0.028, 0.3, wood('#c98d58'), 0.12, 0, 0, 12);
  grip.rotation.z = HALF_PI;
  fork.add(handle, grip);
  fork.userData.biscuit = biscuit;
  return fork;
}

const TOPPINGS = {
  strawberry: () =>
    group(
      sphere(0.034, matte('#e0463f'), 0, 0.02, 0, 1, 1.15, 1, 14),
      sphere(0.022, fabric('#6fa653'), 0, 0.055, 0, 1.2, 0.35, 1.2, 8),
    ),
  bone() {
    const shaft = cylinder(0.011, 0.011, 0.06, matte('#fff4e0'), 0, 0.02, 0, 8);
    shaft.rotation.z = HALF_PI;
    const bone = group(shaft);
    for (const x of [-0.03, 0.03])
      for (const y of [0.01, 0.03]) bone.add(sphere(0.014, matte('#fff4e0'), x, y, 0, 1, 1, 1, 8));
    return bone;
  },
  fish: () =>
    group(
      sphere(0.032, matte('#6fb6d6'), 0, 0.025, 0, 1.35, 0.75, 0.5, 14),
      sphere(0.018, matte('#6fb6d6'), 0.048, 0.025, 0, 0.6, 1.2, 0.4, 8),
      sphere(0.005, matte('#2b2320'), -0.024, 0.031, 0.014, 1, 1, 1, 6),
    ),
  paw() {
    const paw = group(sphere(0.026, fabric('#b5794a'), 0, 0.016, 0, 1.15, 0.9, 0.5, 12));
    for (let i = 0; i < 4; i++)
      paw.add(
        sphere(0.011, fabric('#b5794a'), -0.027 + i * 0.018, 0.041 + (i % 3 ? 0.008 : 0), 0, 1, 1.2, 0.6, 8),
      );
    return paw;
  },
};

const FINISHES = {
  sprinkles(cake) {
    for (let i = 0; i < 26; i++) {
      const turn = i * 2.4;
      const radius = 0.03 + (i % 5) * 0.01;
      cake.add(
        sphere(
          0.006,
          matte(['#e8735f', '#5fa9c8', '#f6c544', '#fffaf2'][i % 4]),
          Math.cos(turn) * radius,
          0.155 - radius * 0.55,
          Math.sin(turn) * radius,
          1.7,
          0.8,
          0.8,
          6,
        ),
      );
    }
  },
  candle(cake) {
    cake.add(
      cylinder(0.007, 0.007, 0.08, matte('#8ec9cf'), 0.03, 0.19, 0.01, 8),
      sphere(0.01, new THREE.MeshBasicMaterial({ color: '#ffb13b' }), 0.03, 0.242, 0.01, 0.8, 1.7, 0.8, 8),
    );
  },
  flag(cake) {
    cake.add(
      cylinder(0.003, 0.003, 0.11, wood('#c98d58'), 0.034, 0.2, 0, 6),
      sphere(0.014, matte('#e0463f'), 0.052, 0.242, 0, 1, 1, 0.35, 10),
      sphere(0.014, matte('#e0463f'), 0.068, 0.242, 0, 1, 1, 0.35, 10),
      sphere(0.015, matte('#e0463f'), 0.06, 0.232, 0, 0.9, 1, 0.35, 10),
    );
  },
};

/** A pupcake as far as it has been decorated: any of `icing`, `topping` and `finish` may be missing. */
export function decoratedPupcake({ icing, topping, finish }) {
  const cake = group(
    cylinder(0.14, 0.15, 0.014, matte('#fffaf2'), 0, 0.007, 0, 24),
    cylinder(0.08, 0.055, 0.075, fabric('#d9a066'), 0, 0.052, 0, 20),
  );
  if (icing)
    cake.add(
      sphere(0.085, matte(icing), 0, 0.1, 0, 1, 0.5, 1, 20),
      sphere(0.06, matte(icing), 0, 0.128, 0, 1, 0.55, 1, 18),
      sphere(0.036, matte(icing), 0, 0.152, 0, 1, 0.6, 1, 16),
    );
  if (topping) {
    const piece = TOPPINGS[topping]();
    piece.position.y = 0.165;
    cake.add(piece);
  }
  if (finish) FINISHES[finish](cake);
  return cake;
}
