/** Hay bales: push every bale onto a marked spot. Bales can be pushed, never pulled. */
import { GAME_LEVELS, RESULT_AFTER } from '../config/game-levels.js';
import { GRID_DIRECTIONS, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { bindSteering, buttonBar } from './brain-teasers.js';
import { afterMoment, createBoard, drawPaw, oval, panel } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { pick } from '../core/helpers.js';
import { puzzle } from '../state/puzzle.js';
import { createElement } from '../ui/hud.js';

const KEY = 'bales';
const CELL = 42;
const YARD = { bushes: 0.13, sameBale: 0.65, patience: 8, enough: 0.7 };

const stepFrom = (size, cell, direction) =>
  cell + GRID_DIRECTIONS[direction][0] + GRID_DIRECTIONS[direction][1] * size;

function reachable(size, isBlocked, from) {
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const cell = queue.pop();
    for (const direction of GRID_DIRECTIONS.keys()) {
      const next = stepFrom(size, cell, direction);
      if (seen.has(next) || isBlocked(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen;
}

/**
 * Starts with every bale in place and pulls them away again, so there is always a way back.
 * `solution` lists the pushes, first one first, as [cell of the bale, direction].
 */
export function createYard(size, baleCount, pulls) {
  for (;;) {
    const walls = Array.from({ length: size * size }, (_, cell) => {
      const x = cell % size;
      const y = (cell / size) | 0;
      return !x || !y || x === size - 1 || y === size - 1 || Math.random() < YARD.bushes;
    });
    const open = walls.flatMap((isWall, cell) => (isWall ? [] : [cell]));
    if (reachable(size, (cell) => walls[cell], open[0]).size !== open.length) continue;
    const spots = new Set();
    while (spots.size < baleCount) spots.add(pick(open));
    const bales = new Set(spots);
    let farmer = pick(open.filter((cell) => !bales.has(cell)));
    const isBlocked = (cell) => walls[cell] || bales.has(cell);
    const solution = [];
    let last = -1;
    for (let i = 0; i < pulls * YARD.patience && solution.length < pulls; i++) {
      const around = reachable(size, isBlocked, farmer);
      const options = [];
      for (const bale of bales)
        for (const direction of GRID_DIRECTIONS.keys()) {
          const beside = stepFrom(size, bale, direction);
          if (!around.has(beside)) continue;
          const beyond = stepFrom(size, beside, direction);
          if (!isBlocked(beyond)) options.push([bale, beside, beyond, direction]);
        }
      if (!options.length) break;
      // staying with one bale for a while takes it further from home
      const same = options.filter(([bale]) => bale === last);
      const [bale, beside, beyond, direction] = pick(
        same.length && Math.random() < YARD.sameBale ? same : options,
      );
      bales.delete(bale);
      bales.add(beside);
      farmer = beyond;
      last = beside;
      solution.unshift([beside, (direction + 2) % GRID_DIRECTIONS.length]);
    }
    const isAway = [...bales].every((cell) => !spots.has(cell));
    if (isAway && solution.length >= pulls * YARD.enough) return { walls, spots, bales, farmer, solution };
  }
}

export function hayBales(level) {
  const { size, bales: baleCount, pulls } = GAME_LEVELS.bales(level);
  const yard = createYard(size, baleCount, pulls);
  const { walls, spots } = yard;
  let bales = new Set(yard.bales);
  let farmer = yard.farmer;
  let facing = 2;
  let history = [];
  let pushes = 0;
  let isOver = false;
  const { canvas, ctx } = createBoard(
    size * CELL,
    size * CELL,
    'Farmyard with hay bales. Walk with the arrow keys.',
  );

  const draw = () => {
    ctx.fillStyle = '#d9c08a';
    ctx.fillRect(0, 0, size * CELL, size * CELL);
    for (let cell = 0; cell < size * size; cell++) {
      const x = (cell % size) * CELL;
      const y = ((cell / size) | 0) * CELL;
      const [cx, cy] = [x + CELL / 2, y + CELL / 2];
      if (walls[cell]) {
        panel(ctx, x + 1, y + 1, CELL - 2, CELL - 2, 9, '#6fa84f');
        oval(ctx, cx - 6, cy - 5, 9, 7, '#8fc266');
        oval(ctx, cx + 8, cy + 5, 8, 6, '#8fc266');
      }
      if (spots.has(cell)) {
        ctx.strokeStyle = '#a8501a';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(x + 6, y + 6, CELL - 12, CELL - 12);
        ctx.setLineDash([]);
      }
      if (bales.has(cell)) {
        const isHome = spots.has(cell);
        panel(ctx, x + 4, y + 6, CELL - 8, CELL - 12, 7, isHome ? '#7fbf5a' : '#e8b84a');
        ctx.strokeStyle = isHome ? '#3f7a34' : '#a8762a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (const at of [14, 28]) {
          ctx.moveTo(x + at, y + 7);
          ctx.lineTo(x + at, y + CELL - 7);
        }
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.translate((farmer % size) * CELL + CELL / 2, ((farmer / size) | 0) * CELL + CELL / 2);
    ctx.rotate((facing * Math.PI) / 2);
    drawPaw(ctx, 0, 1, 16, '#c9581c');
    ctx.restore();
  };

  const countHome = () => [...bales].filter((cell) => spots.has(cell)).length;
  const report = () =>
    setGameMessage(
      `${countHome()} of ${baleCount} bales in place · ${pushes} ${pushes === 1 ? 'push' : 'pushes'}`,
    );

  const walk = (direction) => {
    if (isOver) return;
    facing = direction;
    const next = stepFrom(size, farmer, direction);
    const beyond = stepFrom(size, next, direction);
    const isPush = bales.has(next);
    if (walls[next] || (isPush && (walls[beyond] || bales.has(beyond)))) {
      sound.tone(190, 150, 0.05, 'triangle', 0.07);
      draw();
      return;
    }
    history.push([farmer, new Set(bales), pushes]);
    farmer = next;
    if (isPush) {
      const before = countHome();
      bales.delete(next);
      bales.add(beyond);
      pushes++;
      sound.tone(160, 120, 0.09, 'triangle', 0.1);
      if (countHome() > before) {
        sound.coin();
        setGameMood('yay');
      }
    }
    draw();
    report();
    if (countHome() < baleCount) return;
    isOver = true;
    afterMoment(KEY, RESULT_AFTER.soon, () => winGame(KEY, `All tidy, in ${pushes} pushes!`));
  };

  const goBackTo = ([place, stack, count], rest) => {
    if (isOver) return;
    farmer = place;
    bales = new Set(stack);
    pushes = count;
    history = rest;
    sound.pop();
    draw();
    report();
  };

  puzzle.state = { walk, yard, where: () => farmer };
  const pad = bindSteering(canvas, walk);
  draw();
  setGameMessage('Push every bale onto a dashed spot. You can push one at a time, and never pull.');
  setGameBody(
    canvas,
    pad,
    buttonBar(
      createElement('button', 'Undo', () => history.length && goBackTo(history.at(-1), history.slice(0, -1))),
      createElement('button', 'Start over', () => goBackTo([yard.farmer, yard.bales, 0], [])),
    ),
  );
}
