/** Treat jars: pour until every jar holds one kind of treat. */
import { GAME_LEVELS, RESULT_AFTER } from '../config/game-levels.js';
import { setGameBody, setGameMessage, setGameMood, shuffle, winGame } from './arcade.js';
import { buttonBar, hintButton } from './brain-teasers.js';
import { afterMoment } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { puzzle } from '../state/puzzle.js';
import { createElement } from '../ui/hud.js';

const KEY = 'jars';
const DEPTH = 4;
const EMPTY_JARS = 2;
const LONGEST_SEARCH = 6000;
/** Each kind has a color and a letter, so that it can be told apart without color. */
const KINDS = [
  ['#e0564c', 'B'],
  ['#4a9fd0', 'F'],
  ['#f0b32c', 'C'],
  ['#5fae72', 'P'],
  ['#8e6fc9', 'G'],
  ['#ec7fb0', 'S'],
  ['#8a5a34', 'M'],
  ['#3f4f7a', 'O'],
  ['#8fd9cf', 'T'],
];

/** How many treats would go from one jar to another. */
export function pourSize(jars, from, to) {
  const source = jars[from];
  const target = jars[to];
  if (from === to || !source.length || target.length === DEPTH) return 0;
  const kind = source.at(-1);
  if (target.length && target.at(-1) !== kind) return 0;
  let run = 0;
  while (run < source.length && source[source.length - 1 - run] === kind) run++;
  return Math.min(run, DEPTH - target.length);
}

export function pour(jars, from, to) {
  const size = pourSize(jars, from, to);
  return jars.map((jar, i) => {
    if (i === from) return jar.slice(0, jar.length - size);
    return i === to ? [...jar, ...Array(size).fill(jars[from].at(-1))] : jar;
  });
}

const isSorted = (jar) => jar.length === DEPTH && jar.every((kind) => kind === jar[0]);
export const isFinished = (jars) => jars.every((jar) => !jar.length || isSorted(jar));

/** The pours that finish the puzzle, or null when a search of a fair size finds none. */
export function solveJars(start) {
  const seen = new Set();
  const stack = [[start, null]];
  while (stack.length && seen.size < LONGEST_SEARCH) {
    const [jars, path] = stack.pop();
    if (isFinished(jars)) {
      const pours = [];
      for (let step = path; step; step = step.before) pours.unshift(step.pour);
      return pours;
    }
    const key = jars
      .map((jar) => jar.join(''))
      .sort()
      .join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    jars.forEach((source, from) => {
      if (isSorted(source)) return;
      const isAllOneKind = source.every((kind) => kind === source[0]);
      jars.forEach((target, to) => {
        if (!pourSize(jars, from, to) || (isAllOneKind && !target.length)) return;
        stack.push([pour(jars, from, to), { pour: [from, to], before: path }]);
      });
    });
  }
  return null;
}

function createJars(kinds) {
  for (;;) {
    const treats = shuffle(Array.from({ length: kinds * DEPTH }, (_, i) => i % kinds));
    const jars = Array.from({ length: kinds + EMPTY_JARS }, (_, i) =>
      treats.slice(i * DEPTH, (i + 1) * DEPTH),
    );
    if (!isFinished(jars) && solveJars(jars)) return jars;
  }
}

export function treatJars(level) {
  const { kinds } = GAME_LEVELS.jars(level);
  const start = createJars(kinds);
  let jars = start;
  let chosen = -1;
  let hinted = [];
  let history = [];
  let isOver = false;
  const shelf = createElement('div');
  shelf.className = 'jars';

  const draw = () => {
    shelf.replaceChildren(
      ...jars.map((jar, i) => {
        const button = createElement('button', null, () => choose(i));
        button.id = `jar-${i}`;
        button.classList.toggle('lift', i === chosen);
        button.classList.toggle('hint', hinted.includes(i));
        button.classList.toggle('done', isSorted(jar));
        const letters = jar.map((kind) => KINDS[kind][1]).join(', ');
        button.setAttribute('aria-label', `Jar ${i + 1}: ${letters || 'empty'}`);
        for (const kind of jar) {
          const layer = createElement('i', KINDS[kind][1]);
          layer.style.background = KINDS[kind][0];
          button.append(layer);
        }
        return button;
      }),
    );
  };

  const move = (from, to) => {
    if (!pourSize(jars, from, to)) return false;
    history.push(jars);
    jars = pour(jars, from, to);
    hinted = [];
    sound.crunch();
    if (isSorted(jars[to])) setGameMood('yay');
    if (isFinished(jars)) {
      isOver = true;
      afterMoment(KEY, RESULT_AFTER.soon, () => winGame(KEY, `Every jar sorted in ${history.length} pours!`));
    }
    return true;
  };

  function choose(i) {
    if (isOver) return;
    if (chosen < 0) {
      if (jars[i].length) chosen = i;
      sound.pop();
    } else {
      if (!move(chosen, i) && chosen !== i) sound.tone(200, 150, 0.08, 'triangle', 0.08);
      chosen = -1;
    }
    draw();
    shelf.children[i].focus();
  }

  const goBackTo = (earlier, rest) => {
    if (isOver) return;
    jars = earlier;
    history = rest;
    chosen = -1;
    hinted = [];
    sound.pop();
    draw();
  };

  puzzle.state = { choose, solve: () => solveJars(jars) };
  setGameMessage(
    'Tap a jar, then the jar to pour into. Treats only land on their own kind or in an empty jar.',
  );
  draw();
  setGameBody(
    shelf,
    buttonBar(
      createElement('button', 'Undo', () => history.length && goBackTo(history.at(-1), history.slice(0, -1))),
      createElement('button', 'Start over', () => goBackTo(start, [])),
      hintButton(() => {
        const pours = !isOver && solveJars(jars);
        if (!pours?.length) {
          if (!isOver) setGameMessage('This one is stuck. Undo a few pours and try another way.');
          return false;
        }
        [hinted] = pours;
        setGameMessage(`Pour jar ${hinted[0] + 1} into jar ${hinted[1] + 1}.`);
        draw();
        return true;
      }),
    ),
  );
}
