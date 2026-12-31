/** Keeper's round: one walk past every enclosure, stepping on each path tile exactly once. */
import { GRID_DIRECTIONS, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { bindSteering, buttonBar, hintButton } from './brain-teasers.js';
import { afterMoment, createBoard, dot, drawPaw, panel } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { puzzle } from '../state/puzzle.js';
import { createElement } from '../ui/hud.js';

const KEY = 'round';
const CELL = 46;
const MIXING = 40;

/** A walk over every tile of the grid: start with rows back and forth, then keep re-tying its ends. */
export function createWalk(columns, rows) {
  const walk = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) walk.push(y * columns + (y % 2 ? columns - 1 - x : x));
  const neighbors = (cell) =>
    GRID_DIRECTIONS.map(([dx, dy]) => [(cell % columns) + dx, ((cell / columns) | 0) + dy])
      .filter(([x, y]) => x >= 0 && y >= 0 && x < columns && y < rows)
      .map(([x, y]) => x + y * columns);
  for (let i = 0; i < columns * rows * MIXING; i++) {
    if (Math.random() < 0.5) walk.reverse();
    const next = neighbors(walk[0]);
    const at = walk.indexOf(next[(Math.random() * next.length) | 0]);
    if (at > 1) walk.splice(0, at, ...walk.slice(0, at).reverse());
  }
  return walk;
}

export function keepersRound(level) {
  const columns = Math.min(7, 4 + Math.floor((level + 1) / 3));
  const rows = Math.min(8, 5 + Math.floor(level / 3));
  const total = columns * rows;
  const answer = createWalk(columns, rows);
  // fewer stops leave more to work out
  const stopCount = Math.max(4, Math.round(total / (4 + Math.min(level, 10) * 0.28)));
  const stops = Array.from(
    { length: stopCount },
    (_, i) => answer[Math.round((i / (stopCount - 1)) * (total - 1))],
  );
  let walk = [stops[0]];
  let isOver = false;
  let isDragging = false;
  const { canvas, ctx, pointAt } = createBoard(
    columns * CELL,
    rows * CELL,
    'Zoo paths with numbered enclosures. Walk with the arrow keys.',
  );
  const center = (cell) => [(cell % columns) * CELL + CELL / 2, ((cell / columns) | 0) * CELL + CELL / 2];

  const draw = () => {
    ctx.fillStyle = '#a9d67f';
    ctx.fillRect(0, 0, columns * CELL, rows * CELL);
    for (let cell = 0; cell < total; cell++) {
      const [x, y] = center(cell);
      panel(
        ctx,
        x - CELL / 2 + 2,
        y - CELL / 2 + 2,
        CELL - 4,
        CELL - 4,
        8,
        walk.includes(cell) ? '#f4cf8e' : '#fff3da',
      );
    }
    ctx.strokeStyle = '#c9581c';
    ctx.lineWidth = 14;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const cell of walk) ctx.lineTo(...center(cell));
    ctx.stroke();
    ctx.font = '800 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    stops.forEach((cell, i) => {
      const [x, y] = center(cell);
      dot(ctx, x, y, 15, walk.includes(cell) ? '#2f7d46' : '#3b2417');
      ctx.fillStyle = '#fff';
      ctx.fillText(i + 1, x, y + 1);
    });
    const [x, y] = center(walk.at(-1));
    if (!stops.includes(walk.at(-1))) drawPaw(ctx, x, y, 13, '#fff');
  };

  const nextStop = () => stops.findIndex((cell) => !walk.includes(cell));

  const report = () => {
    const left = total - walk.length;
    if (!left) return;
    const stop = nextStop();
    setGameMessage(
      stop < 0
        ? `${left} tiles are still empty. The last enclosure comes at the very end.`
        : `Next stop: number ${stop + 1}. ${left} ${left === 1 ? 'tile' : 'tiles'} to go.`,
    );
  };

  const canStep = (cell) => {
    const here = walk.at(-1);
    const isNext =
      Math.abs((here % columns) - (cell % columns)) +
        Math.abs(((here / columns) | 0) - ((cell / columns) | 0)) ===
      1;
    if (!isNext || walk.includes(cell)) return false;
    const stop = stops.indexOf(cell);
    return stop < 0 || stop === nextStop();
  };

  const finishStep = () => {
    draw();
    report();
    if (walk.length < total) return;
    isOver = true;
    setGameMessage('Every tile, every enclosure!');
    afterMoment(KEY, 600, () => winGame(KEY, 'All the way around, and everybody got breakfast!'));
  };

  const stepTo = (cell) => {
    if (isOver) return;
    const back = walk.indexOf(cell);
    if (back >= 0) {
      if (back === walk.length - 1) return;
      walk = walk.slice(0, back + 1);
      sound.pop();
    } else if (canStep(cell)) {
      walk.push(cell);
      if (stops.includes(cell)) {
        sound.coin();
        setGameMood('yay');
      } else sound.tone(420, 480, 0.04, 'triangle', 0.06);
    } else return;
    finishStep();
  };

  const cellAt = ([x, y]) => {
    const column = Math.floor(x / CELL);
    const row = Math.floor(y / CELL);
    return column < 0 || row < 0 || column >= columns || row >= rows ? -1 : column + row * columns;
  };

  const pad = bindSteering(canvas, (direction) => {
    const [dx, dy] = GRID_DIRECTIONS[direction];
    const here = walk.at(-1);
    const x = (here % columns) + dx;
    const y = ((here / columns) | 0) + dy;
    if (x >= 0 && y >= 0 && x < columns && y < rows) stepTo(x + y * columns);
  });
  // here a finger draws the walk itself instead of swiping
  canvas.onpointerdown = (event) => {
    isDragging = true;
    canvas.setPointerCapture(event.pointerId);
    const cell = cellAt(pointAt(event));
    if (cell >= 0) stepTo(cell);
  };
  canvas.onpointermove = (event) => {
    const cell = isDragging ? cellAt(pointAt(event)) : -1;
    if (cell >= 0 && (canStep(cell) || cell === walk.at(-2))) stepTo(cell);
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    isDragging = false;
  };

  puzzle.state = { stepTo, answer };
  draw();
  setGameMessage('Draw one walk past the numbers in order. Every tile gets exactly one step.');
  setGameBody(
    canvas,
    pad,
    buttonBar(
      createElement('button', 'Start over', () => {
        if (isOver) return;
        walk = [stops[0]];
        sound.pop();
        draw();
        report();
      }),
      hintButton(() => {
        if (isOver) return false;
        let right = 0;
        while (right < walk.length && walk[right] === answer[right]) right++;
        walk = answer.slice(0, Math.min(total, right + 3));
        finishStep();
        return true;
      }),
    ),
  );
}
