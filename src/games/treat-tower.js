/** Treat tower: drop each biscuit on the one below. What hangs over falls off. */
import { GAME_LEVELS, RESULT_AFTER } from '../config/game-levels.js';
import { loseGame, setGameBody, setGameMessage, setGameMood, winGame } from './arcade.js';
import { afterMoment, createBoard, dot, panel, playFrames } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { puzzle } from '../state/puzzle.js';
import { createElement } from '../ui/hud.js';

const KEY = 'tower';
const BOARD = { width: 300, height: 330, floor: 300 };
const BISCUIT = { height: 24, width: 130, almost: 5, regrow: 6, crumb: 3 };
const VISIBLE_LAYERS = 7;
const FLAVORS = ['#d9a066', '#f7a8bb', '#a9744a', '#f6dc8a', '#9fd6b8', '#c9b0ea'];
const FALLING = 420;
const SCROLL_RATE = 7;
const FASTER_PER_LAYER = 0.018;

export function treatTower(level) {
  const { goal, speed } = GAME_LEVELS.tower(level);
  const tower = [{ x: (BOARD.width - BISCUIT.width) / 2, width: BISCUIT.width }];
  const crumbs = [];
  let moving = { x: 0, width: BISCUIT.width, direction: 1 };
  let scroll = 0;
  let isOver = false;
  let streak = 0;
  const { canvas, ctx } = createBoard(
    BOARD.width,
    BOARD.height,
    'Tower of biscuits. Press Space to drop the next one.',
  );

  const drawBiscuit = (x, y, width, index) => {
    panel(ctx, x, y, width, BISCUIT.height - 2, 8, FLAVORS[index % FLAVORS.length]);
    panel(ctx, x, y, width, 8, 6, '#ffffff66');
    for (let at = x + 14; at < x + width - 8; at += 22) dot(ctx, at, y + 14, 2.6, '#6b432766');
  };
  const heightOf = (layer) => BOARD.floor - (layer + 1) * BISCUIT.height + scroll;

  const draw = () => {
    ctx.fillStyle = '#dff1f8';
    ctx.fillRect(0, 0, BOARD.width, BOARD.height);
    panel(ctx, 20, BOARD.floor + scroll, BOARD.width - 40, 12, 6, '#8a5a34');
    tower.forEach(({ x, width }, i) => drawBiscuit(x, heightOf(i), width, i));
    if (!isOver) drawBiscuit(moving.x, heightOf(tower.length) - 6, moving.width, tower.length);
    for (const crumb of crumbs) drawBiscuit(crumb.x, crumb.y + scroll, crumb.width, crumb.index);
  };

  const report = () =>
    setGameMessage(`${tower.length - 1} of ${goal} biscuits high. Tap when it is right above.`);

  const drop = () => {
    if (isOver) return;
    const below = tower.at(-1);
    const isPerfect = Math.abs(moving.x - below.x) < BISCUIT.almost;
    const left = isPerfect ? below.x : Math.max(moving.x, below.x);
    const right = isPerfect
      ? below.x + below.width
      : Math.min(moving.x + moving.width, below.x + below.width);
    const index = tower.length;
    const y = heightOf(index) - scroll;
    if (right - left < BISCUIT.crumb) {
      isOver = true;
      crumbs.push({ ...moving, y, index, speed: 0 });
      sound.tone(300, 120, 0.3, 'triangle', 0.1);
      afterMoment(KEY, RESULT_AFTER.later, () =>
        loseGame(KEY, `Crumbs everywhere! It was ${index - 1} biscuits high.`),
      );
      return;
    }
    streak = isPerfect ? streak + 1 : 0;
    const width = Math.min(BISCUIT.width, right - left + (streak > 1 ? BISCUIT.regrow : 0));
    tower.push({ x: left, width });
    if (!isPerfect) {
      const isLeft = moving.x < below.x;
      crumbs.push({ x: isLeft ? moving.x : right, width: moving.width - (right - left), y, index, speed: 0 });
    }
    sound.tone(isPerfect ? 620 : 380, isPerfect ? 880 : 300, 0.09, 'triangle', 0.12);
    if (isPerfect) setGameMood('yay');
    const fromLeft = tower.length % 2 === 1;
    moving = { x: fromLeft ? 0 : BOARD.width - width, width, direction: fromLeft ? 1 : -1 };
    report();
    if (tower.length - 1 >= goal) {
      isOver = true;
      afterMoment(KEY, RESULT_AFTER.soon, () =>
        winGame(KEY, `${goal} biscuits high, and nobody ate one. Yet.`),
      );
    }
  };

  canvas.onpointerdown = drop;
  canvas.onkeydown = (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) drop();
  };
  puzzle.state = { drop, getGap: () => moving.x - tower.at(-1).x };
  playFrames(KEY, (dt) => {
    if (!isOver) {
      moving.x += moving.direction * speed * (1 + tower.length * FASTER_PER_LAYER) * dt;
      if (moving.x < 0) moving.direction = 1;
      if (moving.x + moving.width > BOARD.width) moving.direction = -1;
    }
    for (const crumb of crumbs) {
      crumb.speed += FALLING * 2 * dt;
      crumb.y += crumb.speed * dt;
    }
    const wanted = Math.max(0, tower.length - VISIBLE_LAYERS) * BISCUIT.height;
    scroll += (wanted - scroll) * Math.min(1, dt * SCROLL_RATE);
    draw();
  });
  report();
  const button = createElement('button', 'Drop it');
  button.className = 'wideB';
  button.onpointerdown = drop;
  button.onkeydown = canvas.onkeydown;
  setGameBody(canvas, button);
}
