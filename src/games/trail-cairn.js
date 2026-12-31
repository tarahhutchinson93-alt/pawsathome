/** Trail cairn: move the stone tower, one stone at a time, never a big stone on a small one. */
import { GAME_LEVELS, RESULT_AFTER } from '../config/game-levels.js';
import { loseGame, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { buttonBar, hintButton } from './brain-teasers.js';
import { afterMoment, createBoard, oval, panel } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { puzzle } from '../state/puzzle.js';

const KEY = 'cairn';
const BOARD = { width: 330, height: 230, ground: 200 };
const PLACES = 3;
const GOAL = 2;
const STONES = ['#8f99a3', '#a88f78', '#7f8a94', '#b0a493', '#8a8078', '#9aa6a0', '#77828c'];

/** The next stone to move on the shortest way to get everything onto `goal`. */
export function nextMove(piles, goal, size = Math.max(...piles.flat())) {
  if (size < 0) return null;
  const from = piles.findIndex((pile) => pile.includes(size));
  if (from === goal) return nextMove(piles, goal, size - 1);
  const spare = PLACES - from - goal;
  return nextMove(piles, spare, size - 1) ?? [from, goal];
}

const movesNeeded = (piles) => {
  const copy = piles.map((pile) => [...pile]);
  let count = 0;
  for (let move = nextMove(copy, GOAL); move; move = nextMove(copy, GOAL)) {
    copy[move[1]].push(copy[move[0]].pop());
    count++;
  }
  return count;
};

/** Higher levels start with the stones scattered over the three places. */
function createPiles(stones, isScattered) {
  const piles = [[], [], []];
  for (let size = stones - 1; size >= 0; size--)
    piles[isScattered ? (Math.random() * PLACES) | 0 : 0].push(size);
  return piles;
}

export function trailCairn(level) {
  const { stones, spareMoves, isScattered } = GAME_LEVELS.cairn(level);
  let piles;
  do piles = createPiles(stones, isScattered);
  while (movesNeeded(piles) < 2 ** (stones - 1) - 1);
  let movesLeft = movesNeeded(piles) + spareMoves;
  let lifted = -1;
  let hinted = null;
  let isOver = false;
  const { canvas, ctx, pointAt } = createBoard(
    BOARD.width,
    BOARD.height,
    'Three places for stones. The keys 1, 2 and 3 pick a place.',
  );
  const middle = (place) => ((place * 2 + 1) * BOARD.width) / (PLACES * 2);

  const draw = () => {
    ctx.fillStyle = '#cfe6f2';
    ctx.fillRect(0, 0, BOARD.width, BOARD.height);
    ctx.fillStyle = '#b3c9bd';
    ctx.beginPath();
    ctx.moveTo(0, BOARD.ground);
    ctx.lineTo(70, 90);
    ctx.lineTo(140, 160);
    ctx.lineTo(230, 60);
    ctx.lineTo(BOARD.width, 170);
    ctx.lineTo(BOARD.width, BOARD.ground);
    ctx.fill();
    panel(ctx, 0, BOARD.ground, BOARD.width, 40, 0, '#8fb56a');
    piles.forEach((pile, place) => {
      const isGoal = place === GOAL;
      oval(ctx, middle(place), BOARD.ground + 5, 50, 9, isGoal ? '#e8a33a' : '#7a9a55');
      pile.forEach((size, i) => {
        const isLifted = place === lifted && i === pile.length - 1;
        const y = BOARD.ground - 9 - i * 20 - (isLifted ? 24 : 0);
        const rx = 15 + size * 5.4;
        oval(ctx, middle(place), y, rx, 11, STONES[size]);
        oval(ctx, middle(place) - rx * 0.25, y - 4, rx * 0.45, 3, '#ffffff55');
      });
      ctx.font = '800 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = hinted?.includes(place) ? '#a8401a' : '#2f3f24';
      const label = isGoal ? 'Trail mark' : String(place + 1);
      ctx.fillText(
        hinted?.includes(place) ? (hinted[0] === place ? 'From here' : 'To here') : label,
        middle(place),
        BOARD.height - 6,
      );
    });
  };

  const report = () =>
    setGameMessage(
      `Bring all ${stones} stones to the trail mark. ${movesLeft} ${movesLeft === 1 ? 'move' : 'moves'} left.`,
    );

  const choose = (place) => {
    if (isOver || place < 0 || place >= PLACES) return;
    if (lifted < 0) {
      if (piles[place].length) lifted = place;
      sound.pop();
      draw();
      return;
    }
    const stone = piles[lifted].at(-1);
    if (place !== lifted && piles[place].length && piles[place].at(-1) < stone) {
      sound.tone(200, 150, 0.08, 'triangle', 0.08);
      setGameMessage('That stone is too big to sit on a smaller one.');
    } else if (place !== lifted) {
      piles[place].push(piles[lifted].pop());
      movesLeft--;
      hinted = null;
      sound.tone(260, 180, 0.08, 'triangle', 0.13);
      report();
      if (place === GOAL) setGameMood('yay');
    }
    lifted = -1;
    draw();
    if (piles[GOAL].length === stones) {
      isOver = true;
      afterMoment(KEY, RESULT_AFTER.soon, () =>
        winGame(KEY, 'A fine cairn. Now everyone can find the trail!'),
      );
    } else if (movesLeft < 1) {
      isOver = true;
      afterMoment(KEY, RESULT_AFTER.soon, () =>
        loseGame(KEY, 'Out of moves, and the stones roll back down.'),
      );
    }
  };

  canvas.onpointerdown = (event) => choose(Math.floor(pointAt(event)[0] / (BOARD.width / PLACES)));
  canvas.onkeydown = (event) => {
    if (!/^[1-3]$/.test(event.key)) return;
    event.stopPropagation();
    choose(Number(event.key) - 1);
  };
  puzzle.state = { choose, next: () => nextMove(piles, GOAL) };
  draw();
  report();
  setGameBody(
    canvas,
    buttonBar(
      hintButton(() => {
        if (isOver) return false;
        hinted = nextMove(piles, GOAL);
        lifted = -1;
        draw();
        return true;
      }),
    ),
  );
}
