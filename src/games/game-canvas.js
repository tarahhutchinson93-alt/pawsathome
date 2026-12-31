/** What the drawn games share: a sharp canvas, touch positions, little pictures and a frame loop. */
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';

const FULL_CIRCLE = Math.PI * 2;
const MILLISECONDS = 1000;
/** After a hiccup the game carries on where it was instead of jumping ahead. */
const LONGEST_FRAME = 0.05;

/** A canvas that is drawn at twice its size, so that lines stay sharp on phones. */
export function createBoard(width, height, label) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.className = 'gmaze';
  canvas.style.aspectRatio = `${width} / ${height}`;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', label);
  ctx.scale(2, 2);
  const pointAt = (event) => {
    const box = canvas.getBoundingClientRect();
    return [
      ((event.clientX - box.left) / box.width) * width,
      ((event.clientY - box.top) / box.height) * height,
    ];
  };
  return { canvas, ctx, pointAt };
}

/** Calls `step(seconds since the last frame)` until the game is over, closed or `step` returns false. */
export function playFrames(key, step) {
  const state = puzzle.state;
  let last = performance.now();
  const frame = (now) => {
    if (session.openGame !== key || puzzle.state !== state) return;
    const dt = Math.min(LONGEST_FRAME, Math.max(0, (now - last) / MILLISECONDS));
    last = now;
    if (step(dt) !== false) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Runs `finish` a moment later, unless the player has gone somewhere else by then. */
export const afterMoment = (key, milliseconds, finish) =>
  setTimeout(() => session.openGame === key && finish(), milliseconds);

export function dot(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, FULL_CIRCLE);
  ctx.fill();
}

export function oval(ctx, x, y, rx, ry, color, turn = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, FULL_CIRCLE);
  ctx.fill();
}

export function panel(ctx, x, y, width, height, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

export function drawPaw(ctx, x, y, size, color) {
  oval(ctx, x, y + size * 0.3, size * 0.5, size * 0.42, color);
  for (const [dx, dy] of [
    [-0.55, -0.1],
    [-0.2, -0.48],
    [0.2, -0.48],
    [0.55, -0.1],
  ])
    dot(ctx, x + dx * size, y + dy * size, size * 0.18, color);
}

/** Six treats that differ in shape as well as in color. */
export const TREATS = [
  {
    name: 'bone',
    color: '#e8c48a',
    draw(ctx, s) {
      panel(ctx, -s * 0.55, -s * 0.18, s * 1.1, s * 0.36, s * 0.1, '#c99a55');
      for (const x of [-0.55, 0.55])
        for (const y of [-0.22, 0.22]) dot(ctx, x * s, y * s, s * 0.27, '#c99a55');
    },
  },
  {
    name: 'fish',
    color: '#8fd0ea',
    draw(ctx, s) {
      oval(ctx, -s * 0.12, 0, s * 0.62, s * 0.4, '#2f8fc0');
      ctx.beginPath();
      ctx.moveTo(s * 0.35, 0);
      ctx.lineTo(s * 0.82, -s * 0.4);
      ctx.lineTo(s * 0.82, s * 0.4);
      ctx.fill();
      dot(ctx, -s * 0.4, -s * 0.08, s * 0.09, '#fff');
    },
  },
  {
    name: 'heart',
    color: '#f7b3c4',
    draw(ctx, s) {
      ctx.fillStyle = '#d93f68';
      ctx.beginPath();
      ctx.moveTo(0, s * 0.72);
      ctx.bezierCurveTo(-s * 1.15, -s * 0.05, -s * 0.6, -s * 0.85, 0, -s * 0.28);
      ctx.bezierCurveTo(s * 0.6, -s * 0.85, s * 1.15, -s * 0.05, 0, s * 0.72);
      ctx.fill();
    },
  },
  {
    name: 'star',
    color: '#ffe08a',
    draw(ctx, s) {
      ctx.fillStyle = '#d98a10';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const radius = i % 2 ? s * 0.38 : s * 0.82;
        const turn = (i / 10) * FULL_CIRCLE - Math.PI / 2;
        ctx.lineTo(Math.cos(turn) * radius, Math.sin(turn) * radius);
      }
      ctx.fill();
    },
  },
  {
    name: 'carrot',
    color: '#c5e8b4',
    draw(ctx, s) {
      ctx.fillStyle = '#e8742a';
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, -s * 0.3);
      ctx.quadraticCurveTo(0, -s * 0.5, s * 0.36, -s * 0.3);
      ctx.lineTo(0, s * 0.85);
      ctx.fill();
      for (const turn of [-0.5, 0, 0.5])
        oval(ctx, turn * s * 0.45, -s * 0.58, s * 0.11, s * 0.28, '#3f8f3a', turn);
    },
  },
  {
    name: 'ball',
    color: '#d3c2f2',
    draw(ctx, s) {
      dot(ctx, 0, 0, s * 0.68, '#7a55c8');
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = s * 0.12;
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s * 0.3);
      ctx.quadraticCurveTo(0, s * 0.15, s * 0.5, -s * 0.3);
      ctx.moveTo(-s * 0.5, s * 0.35);
      ctx.quadraticCurveTo(0, -s * 0.05, s * 0.5, s * 0.35);
      ctx.stroke();
    },
  },
];

export function drawTreat(ctx, index, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  TREATS[index].draw(ctx, size);
  ctx.restore();
}
