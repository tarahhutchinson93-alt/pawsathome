/** Draws a single paw print or nose print, the way paint leaves it: a little uneven. */
const SPRITE_SIZE = 160;
const SPECKLES = 34;
const sprites = {};

/** Always the same numbers for the same seed, so a print looks alike every time it is drawn. */
function repeatableRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

const oval = (context, x, y, width, height, turn = 0) => {
  context.beginPath();
  context.ellipse(x, y, width, height, turn, 0, 7);
  context.fill();
};

function drawPaw(context, isCat) {
  context.beginPath();
  context.moveTo(0, -8);
  context.bezierCurveTo(22, -8, 42, 20, 38, 38);
  context.bezierCurveTo(33, 56, 14, 46, 0, 46);
  context.bezierCurveTo(-14, 46, -33, 56, -38, 38);
  context.bezierCurveTo(-42, 20, -22, -8, 0, -8);
  context.fill();
  for (const side of [-1, 1]) {
    oval(context, side * 47, -8, isCat ? 14 : 13, isCat ? 16 : 19, side * 0.35);
    oval(context, side * 19, -36, isCat ? 14 : 13, isCat ? 17 : 20, side * 0.1);
    if (isCat) continue;
    oval(context, side * 56, -34, 4, 6, side * 0.4);
    oval(context, side * 23, -64, 4, 6, side * 0.1);
  }
}

function drawNose(context, isCat) {
  // a cat's nose is small, so it gets a closer look
  if (isCat) context.scale(1.3, 1.3);
  context.beginPath();
  if (isCat) {
    context.moveTo(-40, -22);
    context.quadraticCurveTo(0, -40, 40, -22);
    context.quadraticCurveTo(38, 6, 4, 30);
    context.quadraticCurveTo(0, 34, -4, 30);
    context.quadraticCurveTo(-38, 6, -40, -22);
  } else {
    context.moveTo(-56, -14);
    context.bezierCurveTo(-52, -46, 52, -46, 56, -14);
    context.bezierCurveTo(60, 16, 26, 26, 8, 36);
    context.quadraticCurveTo(0, 41, -8, 36);
    context.bezierCurveTo(-26, 26, -60, 16, -56, -14);
  }
  context.fill();
  context.globalCompositeOperation = 'destination-out';
  for (const side of [-1, 1]) {
    if (isCat) oval(context, side * 17, -8, 5, 7, side * 0.7);
    else {
      oval(context, side * 25, -6, 9, 12, side * 0.5);
      oval(context, side * 42, -2, 9, 4, side * -0.3);
    }
  }
  context.fillRect(-1.6, isCat ? 4 : 2, 3.2, 40);
  context.globalCompositeOperation = 'source-over';
}

function printSprite({ kind, animal, color, seed }) {
  const key = [kind, animal, color, seed].join();
  if (sprites[key]) return sprites[key];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SPRITE_SIZE;
  const context = canvas.getContext('2d');
  context.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2 + 6);
  context.fillStyle = color;
  (kind === 'nose' ? drawNose : drawPaw)(context, animal === 'cat');
  const random = repeatableRandom(seed * 77 + 5);
  context.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < SPECKLES; i++) {
    context.globalAlpha = 0.25 + random() * 0.5;
    oval(context, (random() - 0.5) * 120, (random() - 0.5) * 120, 0.8 + random() * 1.9, 0.8 + random() * 1.4);
  }
  return (sprites[key] = canvas);
}

/** Stamps a print about `size` pixels wide, centered on x, y. */
export function stampPrint(context, print, x, y, size, turn = 0) {
  context.save();
  context.translate(x, y);
  context.rotate(turn);
  context.drawImage(printSprite(print), -size / 2, -size / 2, size, size);
  context.restore();
}
