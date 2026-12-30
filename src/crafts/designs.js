/**
 * What the prints turn into. Every design is drawn on a 256 by 256 picture.
 * `prints` is how many it takes, `stamp(i, x, y, size, turn)` puts print number i on the paper,
 * and `finish` adds the details once the paint is dry.
 */
import { HALF_PI, TAU } from '../core/units.js';
import { stampPrint } from './prints.js';

export const ART_SIZE = 256;
const INK = '#5b4336';
const LEAF = '#6fa75c';

const line = (context, points, width = 4, color = INK) => {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(...points[0]);
  for (const point of points.slice(1)) {
    if (point.length === 4) context.quadraticCurveTo(...point);
    else context.lineTo(...point);
  }
  context.stroke();
};

const spot = (context, x, y, width, height = width, color = INK, turn = 0) => {
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(x, y, width, height, turn, 0, 7);
  context.fill();
};

const face = (context, x, y, spread, size = 5) => {
  for (const side of [-1, 1]) spot(context, x + side * spread, y, size, size * 1.15);
  line(
    context,
    [
      [x - spread * 0.45, y + size * 2],
      [x, y + size * 3.4, x + spread * 0.45, y + size * 2],
    ],
    3,
  );
};

/** Ten places evenly spaced along the outline of a heart. */
const HEART_OF_NOSES = [
  [128, 72],
  [164, 46],
  [204, 58],
  [218, 98],
  [198, 142],
  [164, 180],
  [128, 214],
  [92, 180],
  [58, 142],
  [38, 98],
  [52, 58],
  [92, 46],
];
const BALLOONS = [
  [78, 92],
  [130, 62],
  [182, 98],
];

const PAW_DESIGNS = {
  print: {
    name: 'Just the print',
    prints: 1,
    place: (stamp) => stamp(0, 128, 118, 190),
    showsName: true,
  },
  butterfly: {
    name: 'Butterfly',
    prints: 2,
    place(stamp) {
      stamp(0, 72, 122, 138, -HALF_PI + 0.3);
      stamp(1, 184, 122, 138, HALF_PI - 0.3);
    },
    finish(context) {
      spot(context, 128, 134, 9, 48);
      spot(context, 128, 80, 12);
      line(context, [
        [124, 72],
        [110, 50, 96, 48],
      ]);
      line(context, [
        [132, 72],
        [146, 50, 160, 48],
      ]);
      spot(context, 96, 48, 5);
      spot(context, 160, 48, 5);
    },
  },
  flower: {
    name: 'Flower',
    prints: 1,
    place: (stamp) => stamp(0, 128, 92, 150),
    finish(context) {
      line(
        context,
        [
          [128, 132],
          [122, 185, 130, 238],
        ],
        7,
        LEAF,
      );
      spot(context, 98, 190, 26, 11, LEAF, 0.5);
      spot(context, 158, 176, 26, 11, LEAF, -0.5);
    },
  },
  lion: {
    name: 'Little lion',
    prints: 1,
    place: (stamp) => stamp(0, 128, 112, 220),
    finish(context) {
      spot(context, 128, 150, 45, 38, '#ffe3b0');
      face(context, 128, 144, 17);
      spot(context, 128, 152, 7, 5);
      line(
        context,
        [
          [176, 206],
          [206, 214, 214, 184],
        ],
        7,
        '#e2a95c',
      );
      spot(context, 215, 178, 11, 13);
    },
  },
  fish: {
    name: 'Fish',
    prints: 1,
    place: (stamp) => stamp(0, 134, 130, 205, HALF_PI),
    finish(context) {
      spot(context, 84, 116, 9, 9, '#ffffff');
      spot(context, 82, 117, 5);
      line(
        context,
        [
          [70, 146],
          [80, 154, 92, 148],
        ],
        4,
      );
      for (const [x, y, size] of [
        [42, 92, 8],
        [30, 66, 6],
        [50, 46, 9],
      ]) {
        context.strokeStyle = '#7fb8d0';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(x, y, size, 0, 7);
        context.stroke();
      }
    },
  },
  heart: {
    name: 'Two-paw heart',
    prints: 2,
    place(stamp) {
      stamp(0, 98, 116, 142, -0.62);
      stamp(1, 158, 116, 142, 0.62);
    },
    finish(context) {
      context.setLineDash([9, 11]);
      line(
        context,
        [
          [128, 232],
          [20, 150, 28, 84],
          [44, 20, 128, 58],
          [212, 20, 228, 84],
          [236, 150, 128, 232],
        ],
        4,
        '#e98f9f',
      );
      context.setLineDash([]);
    },
  },
  bouquet: {
    name: 'Bouquet',
    prints: 3,
    place(stamp) {
      stamp(0, 70, 92, 92, -0.35);
      stamp(1, 186, 92, 92, 0.35);
      stamp(2, 128, 64, 100);
    },
    finish(context) {
      line(
        context,
        [
          [78, 114],
          [110, 170],
        ],
        5,
        LEAF,
      );
      line(
        context,
        [
          [178, 114],
          [146, 170],
        ],
        5,
        LEAF,
      );
      line(
        context,
        [
          [128, 92],
          [128, 170],
        ],
        5,
        LEAF,
      );
      context.fillStyle = '#8fb7c9';
      context.beginPath();
      context.moveTo(94, 164);
      context.lineTo(162, 164);
      context.lineTo(150, 238);
      context.lineTo(106, 238);
      context.fill();
      line(
        context,
        [
          [96, 184],
          [160, 184],
        ],
        6,
        '#fffaf0',
      );
    },
  },
};

const NOSE_DESIGNS = {
  print: {
    name: 'Just the print',
    prints: 1,
    place: (stamp) => stamp(0, 128, 116, 210),
    showsName: true,
  },
  ladybird: {
    name: 'Ladybug',
    prints: 1,
    place: (stamp) => stamp(0, 128, 140, 240),
    finish(context) {
      spot(context, 128, 78, 28, 22);
      for (const side of [-1, 1]) {
        spot(context, 128 + side * 10, 72, 4, 5, '#ffffff');
        line(
          context,
          [
            [128 + side * 12, 60],
            [128 + side * 18, 42, 128 + side * 30, 40],
          ],
          3,
        );
        for (const y of [112, 138, 162])
          line(
            context,
            [
              [128 + side * 74, y],
              [128 + side * 96, y + 10],
            ],
            5,
          );
        spot(context, 128 + side * 34, 116, 8);
        spot(context, 128 + side * 26, 168, 8);
      }
    },
  },
  strawberry: {
    name: 'Strawberry',
    prints: 1,
    place: (stamp) => stamp(0, 128, 146, 260),
    finish(context) {
      for (let i = -2; i <= 2; i++) spot(context, 128 + i * 20, 84 + Math.abs(i) * 5, 9, 21, LEAF, i * 0.5);
      line(
        context,
        [
          [128, 74],
          [132, 56, 142, 48],
        ],
        6,
        LEAF,
      );
      for (const [x, y] of [
        [84, 122],
        [172, 122],
        [104, 172],
        [152, 172],
        [128, 118],
        [128, 196],
      ])
        spot(context, x, y, 3.4, 5, '#ffe9a8');
    },
  },
  bee: {
    name: 'Bumblebee',
    prints: 1,
    place: (stamp) => stamp(0, 128, 146, 230),
    finish(context) {
      context.globalAlpha = 0.75;
      spot(context, 104, 82, 21, 36, '#cfe6f2', -0.4);
      spot(context, 154, 82, 21, 36, '#cfe6f2', 0.4);
      context.globalAlpha = 1;
      for (const x of [112, 150])
        line(
          context,
          [
            [x, 108],
            [x + 7, 142, x, 176],
          ],
          10,
        );
      face(context, 74, 136, 9, 4);
      line(
        context,
        [
          [206, 142],
          [222, 142],
        ],
        6,
      );
      context.setLineDash([3, 10]);
      line(
        context,
        [
          [232, 150],
          [246, 200, 190, 222],
          [120, 244, 60, 216],
        ],
        3,
      );
      context.setLineDash([]);
    },
  },
  flower: {
    name: 'Daisy',
    prints: 5,
    place(stamp) {
      for (let i = 0; i < 5; i++) {
        const turn = (i / 5) * TAU;
        stamp(i, 128 + Math.sin(turn) * 50, 104 - Math.cos(turn) * 50, 92, turn);
      }
    },
    finish(context) {
      spot(context, 128, 104, 20, 20, '#f6c544');
      line(
        context,
        [
          [128, 168],
          [124, 206, 130, 244],
        ],
        6,
        LEAF,
      );
      spot(context, 154, 210, 22, 9, LEAF, -0.5);
    },
  },
  heart: {
    name: 'Heart of noses',
    prints: HEART_OF_NOSES.length,
    place: (stamp) => HEART_OF_NOSES.forEach(([x, y], i) => stamp(i, x, y, 62)),
  },
  balloons: {
    name: 'Balloons',
    prints: 3,
    place: (stamp) => BALLOONS.forEach(([x, y], i) => stamp(i, x, y, 112)),
    finish(context) {
      for (const [x, y] of BALLOONS)
        line(
          context,
          [
            [x, y + 26],
            [x, 170, 130, 226],
          ],
          3,
        );
      spot(context, 130, 228, 7, 7, '#e98f9f');
    },
  },
};

export const DESIGNS = { paw: PAW_DESIGNS, nose: NOSE_DESIGNS };

export const designOf = (craft) => DESIGNS[craft.k]?.[craft.d] ?? DESIGNS.paw.print;

export const craftTitle = (craft) => `${designOf(craft).name} by ${craft.n.join(' and ')}`;

/** Draws a craft's picture. `printsSoFar` leaves out what has not been pressed yet. */
export function drawCraft(context, craft, printsSoFar = Infinity) {
  const design = designOf(craft);
  design.place((i, x, y, size, turn) => {
    if (i >= printsSoFar) return;
    const maker = i % craft.c.length;
    const print = { kind: craft.k, animal: craft.a[maker], color: craft.c[maker], seed: (craft.u % 7) + i };
    stampPrint(context, print, x, y, size, turn);
  });
  if (printsSoFar < design.prints) return;
  design.finish?.(context);
  if (!design.showsName) return;
  context.fillStyle = INK;
  context.font = '800 30px Nunito, system-ui, sans-serif';
  context.textAlign = 'center';
  context.fillText(craft.n.join(' & '), ART_SIZE / 2, 238, 220);
}
