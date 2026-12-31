/** Treat swap: swap two neighbors to line up three of the same treat. */
import { GAME_LEVELS, RESULT_AFTER } from '../config/game-levels.js';
import { loseGame, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { buttonBar, hintButton } from './brain-teasers.js';
import { TREATS, afterMoment, createBoard, drawTreat, panel, playFrames } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { puzzle } from '../state/puzzle.js';

const KEY = 'swap';
const SIZE = 7;
const CELL = 44;
const FALL_SPEED = 13;
const SWIPE = 18;
const LINE = 3;
/** At the start the lower rows land a little earlier. */
const STAGGER = 0.3;
const PAUSE_BETWEEN_MATCHES = 0.16;
const KEY_STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIZE, ArrowDown: SIZE };

const inSameRow = (a, b) => ((a / SIZE) | 0) === ((b / SIZE) | 0);
const areNeighbors = (a, b) => Math.abs(a - b) === SIZE || (Math.abs(a - b) === 1 && inSameRow(a, b));

/** Every cell that is part of a line of three or more. */
export function findMatches(board) {
  const matched = new Set();
  for (let i = 0; i < board.length; i++) {
    for (const step of [1, SIZE]) {
      const end = i + step * 2;
      const fits = step === 1 ? i % SIZE < SIZE - 2 : end < board.length;
      if (fits && board[i] === board[i + step] && board[i] === board[end])
        [i, i + step, end].forEach((cell) => matched.add(cell));
    }
  }
  return matched;
}

export function findMove(board) {
  for (let i = 0; i < board.length; i++)
    for (const other of [i + 1, i + SIZE]) {
      if (other >= board.length || !areNeighbors(i, other)) continue;
      const tried = [...board];
      [tried[i], tried[other]] = [tried[other], tried[i]];
      if (findMatches(tried).size) return [i, other];
    }
  return null;
}

function createTreats(kinds) {
  const newTreat = () => (Math.random() * kinds) | 0;
  let board;
  do {
    board = Array.from({ length: SIZE * SIZE }, newTreat);
    for (let matches = findMatches(board); matches.size; matches = findMatches(board))
      for (const cell of matches) board[cell] = newTreat();
  } while (!findMove(board));
  return board;
}

export function treatSwap(level) {
  const { kinds, goal, moves: allowed } = GAME_LEVELS.swap(level);
  let moves = allowed;
  let collected = 0;
  let board = createTreats(kinds);
  /** How far above its place each treat still is, in cells. */
  let above = board.map((_, i) => SIZE - ((i / SIZE) | 0) * STAGGER);
  let chosen = -1;
  let hinted = [];
  let wait = 0;
  let isOver = false;
  let press = null;
  const { canvas, ctx, pointAt } = createBoard(
    SIZE * CELL,
    SIZE * CELL,
    'Board of treats. Move with the arrow keys, press Enter on two neighbors to swap them.',
  );

  const report = () =>
    setGameMessage(
      `${Math.min(collected, goal)} of ${goal} treats · ${moves} ${moves === 1 ? 'swap' : 'swaps'} left`,
    );

  const draw = () => {
    ctx.clearRect(0, 0, SIZE * CELL, SIZE * CELL);
    board.forEach((treat, i) => {
      const x = (i % SIZE) * CELL;
      const y = ((i / SIZE) | 0) * CELL;
      panel(ctx, x + 1, y + 1, CELL - 2, CELL - 2, 10, '#fff7e6');
      if (treat < 0) return;
      const top = y - above[i] * CELL;
      if (top < -CELL) return;
      panel(ctx, x + 3, top + 3, CELL - 6, CELL - 6, 11, TREATS[treat].color);
      drawTreat(ctx, treat, x + CELL / 2, top + CELL / 2, 15);
      if (i !== chosen && !hinted.includes(i)) return;
      ctx.strokeStyle = i === chosen ? '#c9581c' : '#3f8f52';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, CELL - 6, CELL - 6, 11);
      ctx.stroke();
    });
  };

  const letFall = () => {
    for (let column = 0; column < SIZE; column++) {
      let gaps = 0;
      for (let row = SIZE - 1; row >= 0; row--) {
        const cell = row * SIZE + column;
        if (board[cell] < 0) gaps++;
        else if (gaps) {
          board[cell + gaps * SIZE] = board[cell];
          above[cell + gaps * SIZE] = gaps;
          board[cell] = -1;
        }
      }
      for (let row = 0; row < gaps; row++) {
        board[row * SIZE + column] = (Math.random() * kinds) | 0;
        above[row * SIZE + column] = gaps;
      }
    }
  };

  const settle = () => {
    const matches = findMatches(board);
    if (matches.size) {
      collected += matches.size;
      for (const cell of matches) board[cell] = -1;
      sound.coin();
      if (matches.size > LINE) setGameMood('yay');
      letFall();
      report();
      wait = PAUSE_BETWEEN_MATCHES;
    } else if (collected >= goal) {
      isOver = true;
      afterMoment(KEY, RESULT_AFTER.soon, () =>
        winGame(KEY, `${collected} treats, with ${moves} swaps to spare!`),
      );
    } else if (moves < 1) {
      isOver = true;
      afterMoment(KEY, RESULT_AFTER.soon, () =>
        loseGame(KEY, `So close: ${collected} of ${goal}. The treats get mixed again.`),
      );
    } else if (!findMove(board)) {
      setGameMessage('No swaps left on the board, so it gets a fresh mix.');
      board = createTreats(kinds);
      above = board.map(() => SIZE);
    }
  };

  const isMoving = () => isOver || wait > 0 || above.some((height) => height > 0);

  const swap = (a, b) => {
    if (isMoving() || b < 0 || b >= board.length || !areNeighbors(a, b)) return;
    hinted = [];
    chosen = -1;
    [board[a], board[b]] = [board[b], board[a]];
    if (!findMatches(board).size) {
      [board[a], board[b]] = [board[b], board[a]];
      sound.tone(200, 150, 0.08, 'triangle', 0.08);
      setGameMessage('That swap doesn’t line up three. Try another.');
      draw();
      return;
    }
    moves--;
    settle();
  };

  const choose = (cell) => {
    if (isMoving()) return;
    sound.tone(480, 560, 0.05, 'triangle', 0.07);
    if (chosen >= 0 && areNeighbors(chosen, cell)) swap(chosen, cell);
    else chosen = chosen === cell ? -1 : cell;
    draw();
  };

  const cellAt = ([x, y]) => {
    const column = Math.min(SIZE - 1, Math.max(0, Math.floor(x / CELL)));
    return Math.min(SIZE - 1, Math.max(0, Math.floor(y / CELL))) * SIZE + column;
  };

  canvas.onpointerdown = (event) => {
    press = pointAt(event);
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove = (event) => {
    if (!press) return;
    const [x, y] = pointAt(event);
    const dx = x - press[0];
    const dy = y - press[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    const from = cellAt(press);
    press = null;
    swap(from, from + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * SIZE));
  };
  canvas.onpointerup = () => {
    if (press) choose(cellAt(press));
    press = null;
  };
  canvas.onpointercancel = () => {
    press = null;
  };
  let cursor = 0;
  canvas.onkeydown = (event) => {
    if (KEY_STEPS[event.key]) {
      cursor = (cursor + KEY_STEPS[event.key] + board.length) % board.length;
      hinted = [cursor];
      draw();
    } else if (event.key === 'Enter' || event.key === ' ') choose(cursor);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  puzzle.state = { swap, getMove: () => (isMoving() ? null : findMove(board)) };
  playFrames(KEY, (dt) => {
    const wasFalling = above.some((height) => height > 0);
    above = above.map((height) => Math.max(0, height - dt * FALL_SPEED));
    if (wasFalling && !above.some((height) => height > 0)) wait = PAUSE_BETWEEN_MATCHES;
    else if (wait > 0 && !wasFalling && (wait -= dt) <= 0) settle();
    draw();
  });
  report();
  setGameBody(
    canvas,
    buttonBar(
      hintButton(() => {
        const move = !isMoving() && findMove(board);
        if (!move) return false;
        hinted = move;
        return true;
      }),
    ),
  );
}
