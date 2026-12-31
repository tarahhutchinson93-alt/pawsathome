/** Peekaboo burrows: greet the gophers before they duck, and leave the hedgehog alone. */
import { GAME_LEVELS, RESULT_AFTER } from '../config/game-levels.js';
import { loseGame, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { afterMoment, createBoard, dot, oval, panel, playFrames } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { pick, randomBetween } from '../core/helpers.js';
import { puzzle } from '../state/puzzle.js';

const KEY = 'burrows';
const COLUMNS = 3;
const CELL = 100;
const SECONDS = 30;
const POP = { speed: 11, reachable: 0.25, gone: 0.04 };
const FIRST_AFTER = 0.8;
const CHEER_EVERY = 5;
const HEARTS = 3;

function drawCritter(ctx, isPrickly, x, y, isHappy) {
  if (isPrickly) {
    ctx.fillStyle = '#5a4030';
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const angle = Math.PI + (i / 18) * Math.PI;
      const radius = i % 2 ? 27 : 37;
      ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.lineTo(x + 30, y + 40);
    ctx.lineTo(x - 30, y + 40);
    ctx.fill();
  } else {
    dot(ctx, x - 19, y - 20, 9, '#a9744a');
    dot(ctx, x + 19, y - 20, 9, '#a9744a');
  }
  const fur = isPrickly ? '#e8c9a0' : '#c98d58';
  oval(ctx, x, y + 6, isPrickly ? 23 : 28, 30, fur);
  oval(ctx, x, y + 14, 14, 11, '#f7e3c4');
  for (const side of [-1, 1]) {
    if (isHappy) {
      ctx.strokeStyle = '#2b1d14';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + side * 11, y + 1, 5, Math.PI, 0);
      ctx.stroke();
    } else dot(ctx, x + side * 11, y - 1, 4, '#2b1d14');
  }
  oval(ctx, x, y + 9, 5, 3.6, '#4a2c1c');
  if (!isPrickly) panel(ctx, x - 5, y + 18, 10, 9, 2, '#fff');
}

export function burrowPop(level) {
  const { goal, stay, pricklyShare, mostAtOnce } = GAME_LEVELS.burrows(level);
  const burrows = Array.from({ length: COLUMNS * COLUMNS }, () => ({ height: 0, left: 0 }));
  let greeted = 0;
  let hearts = HEARTS;
  let timeLeft = SECONDS;
  let nextIn = FIRST_AFTER;
  let isOver = false;
  const { canvas, ctx, pointAt } = createBoard(
    COLUMNS * CELL,
    COLUMNS * CELL,
    'Nine burrows. The keys 1 to 9 stand for the burrows, from top left to bottom right.',
  );

  const draw = () => {
    ctx.fillStyle = '#a9d67f';
    ctx.fillRect(0, 0, COLUMNS * CELL, COLUMNS * CELL);
    burrows.forEach((burrow, i) => {
      const x = (i % COLUMNS) * CELL + CELL / 2;
      const y = ((i / COLUMNS) | 0) * CELL + 76;
      oval(ctx, x, y, 40, 16, '#8a5a34');
      oval(ctx, x, y, 34, 12, '#4a2c1c');
      if (burrow.height > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - CELL / 2, y - CELL, CELL, CELL + 4);
        ctx.clip();
        drawCritter(ctx, burrow.isPrickly, x, y - 32 + (1 - burrow.height) * 80, burrow.isGreeted);
        ctx.restore();
      }
      oval(ctx, x, y + 14, 42, 9, '#8fc266');
    });
  };

  const report = () =>
    setGameMessage(
      `${greeted} of ${goal} gophers · ${Math.ceil(timeLeft)} seconds · ${hearts} ${hearts === 1 ? 'heart' : 'hearts'}`,
    );

  const finish = (hasWon, text) => {
    isOver = true;
    afterMoment(KEY, RESULT_AFTER.soon, () => (hasWon ? winGame : loseGame)(KEY, text));
  };

  const greet = (i) => {
    const burrow = burrows[i];
    if (isOver || !burrow || burrow.left <= 0 || burrow.isGreeted || burrow.height < POP.reachable) return;
    burrow.isGreeted = true;
    burrow.left = 0.3;
    if (burrow.isPrickly) {
      hearts--;
      sound.tone(700, 200, 0.12, 'square', 0.05);
      setGameMood('oops');
      if (!hearts) finish(false, 'Ouch, prickles! The hedgehog would like some peace.');
    } else {
      greeted++;
      sound.coin();
      if (greeted % CHEER_EVERY === 0) setGameMood('yay');
      if (greeted >= goal) finish(true, `${goal} gophers said hello!`);
    }
    report();
  };

  canvas.onpointerdown = (event) => {
    const [x, y] = pointAt(event);
    greet(Math.floor(x / CELL) + Math.floor(y / CELL) * COLUMNS);
  };
  canvas.onkeydown = (event) => {
    if (!/^[1-9]$/.test(event.key)) return;
    event.stopPropagation();
    greet(Number(event.key) - 1);
  };
  puzzle.state = { greet, burrows };
  let shownSecond = SECONDS;
  playFrames(KEY, (dt) => {
    if (!isOver) {
      timeLeft -= dt;
      nextIn -= dt;
      if (timeLeft <= 0) finish(false, `Time is up: ${greeted} of ${goal}. They pop up again if you wait.`);
      if (Math.ceil(timeLeft) !== shownSecond && timeLeft > 0) {
        shownSecond = Math.ceil(timeLeft);
        report();
      }
    }
    const empty = burrows.filter((burrow) => burrow.left <= 0 && burrow.height <= 0);
    if (!isOver && nextIn < 0 && burrows.length - empty.length < mostAtOnce) {
      Object.assign(pick(empty), {
        left: stay * randomBetween(1.2, 0.85),
        isPrickly: Math.random() < pricklyShare,
        isGreeted: false,
      });
      nextIn = randomBetween(0.5, 0.15);
    }
    for (const burrow of burrows) {
      burrow.left -= dt;
      const wanted = burrow.left > 0 ? 1 : 0;
      burrow.height += (wanted - burrow.height) * Math.min(1, dt * POP.speed);
      if (!wanted && burrow.height < POP.gone) burrow.height = 0;
    }
    draw();
  });
  report();
  setGameBody(canvas);
}
