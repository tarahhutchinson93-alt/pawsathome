/** Rocking chair, canopy bed, garden swing, dressing table, story stack and chess table. */
import { sound } from '../../audio/sound-effects.js';
import { ease, lerp, pick } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import {
  animateOver,
  enjoy,
  leave,
  pointOn,
  tapWithPaw,
  tell,
  tiltHead,
  walkToFront,
} from './furniture-kit.js';
import { RESTING_ACTIONS } from '../object-actions.js';
import { FURNITURE_USES, climbOn, setStatus } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { glossy } from '../../wardrobe/party-items.js';

/** Radians each way, and swings per second in radians. */
const ROCKING = { reach: 0.13, pace: 2.4 };
const SWING = { reach: 0.16, pace: 1.9, height: 0.52 };

/** Swaying furniture eases in while someone is on it and settles once they leave. */
function sway(parts, dt, now, { reach, pace }) {
  parts.amount = lerp(parts.amount ?? 0, parts.isMoving ? 1 : 0, ease(1.5, dt));
  parts.moving.rotation.x = Math.sin(now * pace) * reach * parts.amount;
}

/** Sits on something that sways, for as long as it is comfortable. */
function* swayAlong(pet, item, height, status, ending) {
  const parts = item.o.userData;
  yield* climbOn(pet, item, 0, 0.02, height);
  setStatus(pet, status);
  holdPose(pet, pet.model.cat ? 'loaf' : 'lie', item.o.rotation.y);
  try {
    parts.isMoving = true;
    for (let time = 0; time < 8; time += clock.frameSeconds) {
      pet.pos.y = height + parts.moving.rotation.x * -0.12;
      if (time > 4) pet.isDozing = true;
      yield seconds(0);
    }
  } finally {
    parts.isMoving = false;
    pet.isDozing = false;
  }
  tell(pet, ending);
  yield* enjoy(pet, 11);
  yield* leave(pet);
}

const rockingChair = {
  key: 'rocker',
  name: 'Rocking chair',
  price: 55,
  rooms: ['living', 'den', 'sun'],
  width: 1.15,
  depth: 1.25,
  likedBy: { dog: 5, cat: 8 },
  colors: ['#e59a7c', '#8fb7c9', '#9cb887', '#c9b6e8'],
  button: 'Rock gently',
  build(color) {
    const timber = wood('#a8683b');
    const cushion = fabric(color);
    const moving = group(
      roundedBox(0.86, 0.07, 0.8, 0.03, timber, 0, 0.42, 0),
      roundedBox(0.78, 0.12, 0.72, 0.06, cushion, 0, 0.5, 0.02),
      roundedBox(0.86, 0.12, 0.06, 0.03, timber, 0, 1.24, -0.44),
      roundedBox(0.66, 0.46, 0.1, 0.05, cushion, 0, 0.86, -0.38),
    );
    for (const x of [-0.36, -0.18, 0, 0.18, 0.36])
      moving.add(cylinder(0.02, 0.02, 0.8, timber, x, 0.84, -0.42, 8));
    for (const side of [-0.42, 0.42]) {
      const runner = torus(1.3, 0.03, timber, side, 1.33, 0, 1);
      runner.rotation.set(0, HALF_PI, 0);
      runner.geometry.rotateZ(-HALF_PI - 0.5);
      moving.add(
        runner,
        roundedBox(0.09, 0.05, 0.76, 0.02, timber, side, 0.74, 0.02),
        cylinder(0.025, 0.025, 0.68, timber, side, 0.4, 0.34, 8),
        cylinder(0.025, 0.025, 0.4, timber, side, 0.24, -0.34, 8),
      );
    }
    const model = group(moving);
    model.userData.moving = moving;
    return model;
  },
  *use(pet, item) {
    yield* swayAlong(
      pet,
      item,
      0.56,
      'rocking',
      `Creak, creak, creak. ${pet.data.name} is a hundred years old and loves it.`,
    );
  },
  animate: (parts, dt, now) => sway(parts, dt, now, ROCKING),
};

const gardenSwing = {
  key: 'swing',
  name: 'Garden swing',
  price: 90,
  rooms: ['sun', 'play'],
  width: 2.1,
  depth: 1.2,
  likedBy: { dog: 6, cat: 7 },
  colors: ['#7fae6a', '#e98f9f', '#5fa9c8', '#f2b84b'],
  button: 'Swing',
  build(color) {
    const frame = matte('#fff6e6');
    const rope = matte('#c9a477');
    const moving = group(
      roundedBox(1.5, 0.07, 0.62, 0.03, wood('#c98d58'), 0, -1.38, 0),
      roundedBox(1.42, 0.11, 0.56, 0.05, fabric(color), 0, -1.3, 0),
      roundedBox(1.42, 0.38, 0.1, 0.05, fabric(color), 0, -1.06, -0.3),
    );
    for (const x of [-0.7, 0.7])
      for (const z of [-0.27, 0.27]) moving.add(cylinder(0.012, 0.012, 1.4, rope, x, -0.7, z, 6));
    moving.position.y = 1.82;
    const beam = cylinder(0.05, 0.05, 2, frame, 0, 1.84, 0, 14);
    beam.rotation.z = HALF_PI;
    const model = group(beam, moving, roundedBox(2.1, 0.05, 1.2, 0.02, fabric(color), 0, 2.02, 0));
    for (const x of [-0.95, 0.95])
      for (const lean of [-1, 1]) {
        const leg = cylinder(0.04, 0.045, 1.94, frame, x, 0.93, lean * 0.27, 12);
        leg.rotation.x = lean * -0.27;
        model.add(leg);
      }
    model.userData.moving = moving;
    return model;
  },
  *use(pet, item) {
    yield* swayAlong(
      pet,
      item,
      SWING.height,
      'swinging',
      `Back and forth, back and forth. ${pet.data.name} may never get off.`,
    );
  },
  animate: (parts, dt, now) => sway(parts, dt, now, SWING),
};

const canopyBed = {
  key: 'canopybed',
  name: 'Canopy bed',
  price: 120,
  rooms: ['bedroom'],
  width: 2.2,
  depth: 2.1,
  height: 0.5,
  seats: [
    [-0.45, 0.1],
    [0.5, 0.15],
  ],
  likedBy: { dog: 9, cat: 9 },
  colors: ['#c9b6e8', '#f3a9bd', '#8fc3d6', '#f6e0a8'],
  button: 'Sleep like royalty',
  actions: RESTING_ACTIONS,
  build(color) {
    const post = wood('#fff3e0');
    const quilt = fabric(color);
    const veil = matte(color, { transparent: true, opacity: 0.55, side: 2 });
    const model = group(
      roundedBox(2.05, 0.26, 1.95, 0.06, post, 0, 0.18, 0),
      roundedBox(1.92, 0.2, 1.84, 0.09, fabric('#fffaf2'), 0, 0.38, 0),
      roundedBox(1.96, 0.1, 1.22, 0.05, quilt, 0, 0.47, 0.32),
      roundedBox(0.76, 0.16, 0.44, 0.08, fabric('#fffaf2'), -0.45, 0.53, -0.62),
      roundedBox(0.76, 0.16, 0.44, 0.08, fabric('#fffaf2'), 0.45, 0.53, -0.62),
      roundedBox(2.05, 0.75, 0.09, 0.05, post, 0, 0.62, -0.98),
      roundedBox(2.1, 0.07, 2, 0.03, post, 0, 2.05, 0),
      roundedBox(2.14, 0.2, 2.04, 0.04, quilt, 0, 1.95, 0),
    );
    for (const x of [-0.97, 0.97])
      for (const z of [-0.93, 0.93]) {
        model.add(
          cylinder(0.04, 0.05, 2.05, post, x, 1.02, z, 12),
          sphere(0.07, glossy('#e3b448', 0.3), x, 2.14, z),
        );
        const curtain = cylinder(0.07, 0.13, 1.5, veil, x, 1.12, z, 14);
        curtain.castShadow = false;
        model.add(curtain);
      }
    return model;
  },
  use: (pet, item, quiet, seat) => FURNITURE_USES.rest(pet, item, quiet, seat),
};

const LOOKS = ['fabulous', 'mysterious', 'ready for the red carpet', 'extremely fluffy', 'like a movie star'];

const dressingTable = {
  key: 'vanity',
  name: 'Dressing table',
  price: 60,
  rooms: ['bedroom'],
  width: 1.35,
  depth: 0.75,
  likedBy: { dog: 4, cat: 7 },
  colors: ['#fff3e0', '#f3b9c6', '#a56f43'],
  button: 'Get ready',
  build(color) {
    const body = wood(color);
    const gold = glossy('#e3b448', 0.3);
    const model = group(
      roundedBox(1.3, 0.07, 0.6, 0.025, body, 0, 0.62, 0),
      roundedBox(1.2, 0.16, 0.5, 0.02, body, 0, 0.52, 0),
      cylinder(0.33, 0.33, 0.03, body, 0, 1.08, -0.22, 34),
      cylinder(0.28, 0.28, 0.035, glossy('#d3e8f0', 0.04), 0, 1.08, -0.215, 34),
      cylinder(0.05, 0.05, 0.12, glossy('#e98f9f', 0.25), 0.42, 0.72, 0.02, 14),
      sphere(0.035, gold, 0.42, 0.81, 0.02),
      cylinder(0.07, 0.07, 0.06, matte('#fff6ee'), -0.42, 0.69, 0.05, 18),
      sphere(0.07, fabric('#f7c9d4'), -0.42, 0.75, 0.05, 1, 0.7, 1, 12),
      sphere(0.022, gold, 0, 0.52, 0.26),
    );
    for (const face of model.children.slice(2, 4)) face.rotation.x = HALF_PI;
    for (const x of [-0.56, 0.56])
      for (const z of [-0.2, 0.2]) model.add(cylinder(0.03, 0.02, 0.46, body, x, 0.23, z, 10));
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'getting ready', { gap: 0.34 });
    holdPose(pet, 'reach', pet.yaw, pointOn(item, 0, 1.08, -0.2));
    for (const lean of [0.35, -0.35]) {
      tiltHead(pet, 0.8, lean);
      yield seconds(0.9);
    }
    yield* tapWithPaw(pet, item);
    emitParticles('smoke', pointOn(item, -0.42, 0.8, 0.1), 5, { z: 0.16 });
    pet.shake = 0.7;
    yield seconds(1.1);
    holdPose(pet, 'sit', angleToCamera(pet));
    tell(pet, `${pet.data.name} looks ${pick(LOOKS)}.`);
    yield* enjoy(pet, 10, 'star');
  },
};

const TALES = [
  'The Three Little Kibbles',
  'Goldie and the Three Bowls',
  'The Cat Who Sat (Wherever It Liked)',
  'Twenty Naps Under the Sofa',
  'The Very Good Dog',
];

const storyStack = {
  key: 'stories',
  name: 'Story corner',
  price: 35,
  rooms: ['den', 'bedroom'],
  width: 1.3,
  depth: 1,
  likedBy: { dog: 5, cat: 7 },
  colors: ['#d98f7a', '#8fb7a3', '#9b86c9'],
  button: 'Listen to a story',
  build(color) {
    const model = group(cylinder(0.6, 0.62, 0.14, fabric(color), 0, 0.08, 0, 34));
    const covers = ['#e8725a', '#5fa9c8', '#f6c544', '#9cc47f', '#c9b6e8', '#e98f9f'];
    for (let i = 0; i < 6; i++) {
      const book = group(
        roundedBox(0.42, 0.06, 0.3, 0.01, matte(covers[i]), 0, 0, 0),
        roundedBox(0.4, 0.045, 0.29, 0.005, matte('#fffaf0'), 0.018, 0, 0.008),
      );
      book.position.set(0.42, 0.18 + i * 0.062, -0.3);
      book.rotation.y = Math.sin(i * 2.3) * 0.3;
      model.add(book);
    }
    const open = group(
      roundedBox(0.24, 0.02, 0.32, 0.008, matte('#fffaf0'), -0.118, 0, 0),
      roundedBox(0.24, 0.02, 0.32, 0.008, matte('#fffaf0'), 0.118, 0, 0),
    );
    open.children[0].rotation.z = 0.12;
    open.children[1].rotation.z = -0.12;
    open.position.set(-0.05, 0.18, 0.28);
    model.add(open);
    return model;
  },
  *use(pet, item) {
    yield* climbOn(pet, item, -0.12, -0.1, 0.15);
    setStatus(pet, 'listening to a story');
    holdPose(pet, pet.model.cat ? 'loaf' : 'lie', item.o.rotation.y, null);
    tell(pet, `Tonight’s story: “${pick(TALES)}”.`);
    for (const lean of [0.3, -0.3, 0.2]) {
      yield seconds(1.6);
      tiltHead(pet, 1, lean);
      sound.tone(520, 540, 0.05, 'triangle', 0.05);
    }
    pet.yawn();
    yield seconds(2);
    pet.isDozing = true;
    yield seconds(3.5);
    pet.isDozing = false;
    tell(pet, `${pet.data.name} fell asleep just before the ending, as always.`);
    yield* enjoy(pet, 11);
    yield* leave(pet);
  },
};

const BOARD = { squares: 8, square: 0.085, top: 0.62 };

const chessTable = {
  key: 'chess',
  name: 'Chess table',
  price: 45,
  rooms: ['den', 'living'],
  width: 0.95,
  depth: 0.95,
  likedBy: { dog: 4, cat: 8 },
  colors: ['#a56f43', '#fff1dc', '#5f7f78'],
  button: 'Make a move',
  build(color) {
    const body = wood(color);
    const model = group(
      roundedBox(0.9, 0.06, 0.9, 0.025, body, 0, BOARD.top - 0.05, 0),
      cylinder(0.06, 0.08, 0.52, body, 0, 0.29, 0, 16),
      cylinder(0.26, 0.3, 0.05, body, 0, 0.025, 0, 26),
    );
    const light = matte('#fff3da');
    const dark = matte('#8a5a3c');
    const offset = ((BOARD.squares - 1) / 2) * BOARD.square;
    for (let row = 0; row < BOARD.squares; row++)
      for (let column = 0; column < BOARD.squares; column++)
        model.add(
          roundedBox(
            BOARD.square,
            0.012,
            BOARD.square,
            0.002,
            (row + column) % 2 ? dark : light,
            column * BOARD.square - offset,
            BOARD.top - 0.014,
            row * BOARD.square - offset,
          ),
        );
    const pieces = [];
    for (let i = 0; i < 12; i++) {
      const isWhite = i < 6;
      const paint = glossy(isWhite ? '#fffaf2' : '#4a3a3a', 0.35);
      const height = 0.07 + (i % 3) * 0.02;
      const piece = group(
        cylinder(0.014, 0.027, height, paint, 0, height / 2, 0, 12),
        sphere(0.019, paint, 0, height + 0.008, 0),
      );
      piece.position.set(
        (i % 6) * BOARD.square - offset + BOARD.square,
        BOARD.top,
        (isWhite ? 1 : -1) * (offset - (i % 2) * BOARD.square),
      );
      pieces.push(piece);
      model.add(piece);
    }
    model.userData.pieces = pieces;
    return model;
  },
  *use(pet, item) {
    const piece = pick(item.o.userData.pieces);
    const start = piece.position.clone();
    yield* walkToFront(pet, item, 'thinking very hard', { gap: 0.3 });
    holdPose(pet, 'reach', pet.yaw, pointOn(item, 0, BOARD.top, 0));
    tiltHead(pet, 1.6, 0.35);
    yield seconds(2.2);
    yield* tapWithPaw(pet, item);
    try {
      if (pet.model.cat) {
        yield* animateOver(0.5, (progress) => {
          piece.position.x = lerp(start.x, 0.62, progress);
          piece.position.y = start.y - Math.max(0, progress - 0.6) * 1.4;
          piece.rotation.z = -progress * 2.4;
        });
        sound.tone(900, 500, 0.08, 'square', 0.08);
        tell(pet, `${pet.data.name} knocked one off the edge. Checkmate.`);
      } else {
        yield* animateOver(0.6, (progress) => (piece.position.z = lerp(start.z, 0, progress)));
        sound.pop();
        tell(pet, `${pet.data.name} moved a piece with one nose. A bold opening.`);
      }
      holdPose(pet, 'sit', angleToCamera(pet));
      yield* enjoy(pet, 9, 'star');
      yield seconds(1.5);
    } finally {
      piece.position.copy(start);
      piece.rotation.z = 0;
    }
  },
};

export const COZY_FURNITURE = [rockingChair, canopyBed, dressingTable, gardenSwing, storyStack, chessTable];
